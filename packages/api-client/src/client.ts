import createClient, { type Client } from 'openapi-fetch';
import { tracked } from './activity';
import { readJson, toApiError } from './errors';
import type { CatalogPaths } from './catalog';
import type { paths } from './schema';

export type Locale = 'th' | 'en';
export type ClientKind = 'backoffice' | 'storefront' | 'native';
/** Generated paths plus the Iteration 2 ones written by hand until the backend exports them. */
export type ApiPaths = paths & CatalogPaths;
export type ApiClient = Client<ApiPaths>;

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken: () => string | null;
  refresh: () => Promise<string | null>;
  onSessionExpired: () => void;
  locale: () => Locale;
  client: ClientKind;
  clientVersion: string;
  /** Extra headers per request, e.g. the cookie forwarded by storefront SSR. */
  headers?: () => Record<string, string>;
  fetch?: (request: Request) => Promise<Response>;
}

// Only an expired or missing session is worth a refresh; a wrong password is not.
const REFRESHABLE = new Set(['401', 'ER-001-005']);

export function createApiClient(opts: ApiClientOptions): ApiClient {
  const baseFetch = opts.fetch ?? ((request: Request) => fetch(request));

  function send(request: Request, token: string | null): Promise<Response> {
    const headers = new Headers(request.headers);
    headers.set('Accept-Language', opts.locale());
    headers.set('X-Request-Id', crypto.randomUUID());
    headers.set('X-Client', opts.client);
    headers.set('X-Client-Version', opts.clientVersion);
    headers.set('X-Requested-With', 'vendora');
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    for (const [name, value] of Object.entries(opts.headers?.() ?? {})) {
      headers.set(name, value);
    }
    return baseFetch(new Request(request, { headers }));
  }

  async function apiFetch(request: Request): Promise<Response> {
    const retry = request.clone();
    let response = await send(request, opts.getAccessToken());
    if (
      response.status === 401 &&
      REFRESHABLE.has((await readJson<{ errorCode?: string }>(response))?.errorCode ?? '')
    ) {
      const token = await opts.refresh();
      if (token) {
        response = await send(retry, token);
      }
      if (!token || response.status === 401) {
        opts.onSessionExpired();
      }
    }
    if (response.status === 304) {
      return response;
    }
    const body = response.ok ? await readJson<{ status?: string }>(response) : null;
    if (!response.ok || body?.status === 'E') {
      throw await toApiError(response);
    }
    return response;
  }

  return createClient<ApiPaths>({
    baseUrl: opts.baseUrl,
    fetch: (request) => tracked(request, () => apiFetch(request)),
  });
}

type DataOf<R> = R extends { data?: infer Body } ? (Body extends { data?: infer D } ? D : undefined) : never;

/** Returns the `data` of the ApiResponse envelope; errors were already thrown as ApiError. */
export function unwrap<R extends { data?: unknown }>(result: R): DataOf<R> {
  return (result.data as { data?: unknown } | undefined)?.data as DataOf<R>;
}
