export interface FieldError {
  field: string;
  code?: string;
  message: string;
}

// A failed call: business errors carry an ER-xxx-xxx code, system errors the HTTP status as text.
export class ApiError extends Error {
  readonly status: number;
  readonly errorCode: string;
  readonly displayMessage: string;
  readonly data: unknown;
  readonly requestId?: string;
  /** Seconds from the `Retry-After` header (ER-000-007 RATE_LIMITED), when the server sent one. */
  readonly retryAfter?: number;

  constructor(
    status: number,
    errorCode: string,
    displayMessage: string,
    data: unknown,
    requestId?: string,
    retryAfter?: number,
  ) {
    super(displayMessage || errorCode);
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = errorCode;
    this.displayMessage = displayMessage;
    this.data = data;
    this.requestId = requestId;
    this.retryAfter = retryAfter;
  }

  fieldErrors(): Record<string, string> {
    const list = (this.data as { fieldErrors?: FieldError[] } | null)?.fieldErrors ?? [];
    return Object.fromEntries(list.map((e) => [e.field, e.message]));
  }
}

interface ErrorBody {
  errorCode?: string;
  displayMessage?: string;
  data?: unknown;
  requestId?: string;
}

export async function toApiError(response: Response): Promise<ApiError> {
  const body = await readJson<ErrorBody>(response);
  return new ApiError(
    response.status,
    body?.errorCode ?? String(response.status),
    body?.displayMessage ?? '',
    body?.data ?? null,
    body?.requestId ?? response.headers.get('X-Request-Id') ?? undefined,
    parseRetryAfter(response.headers.get('Retry-After')),
  );
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value || !/^\d{1,6}$/.test(value.trim())) return undefined;
  return Number(value.trim());
}

export async function readJson<T>(response: Response): Promise<T | null> {
  try {
    return (await response.clone().json()) as T;
  } catch {
    return null;
  }
}
