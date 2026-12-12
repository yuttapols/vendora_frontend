import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { createApiClient } from './client';
import { createMessages } from './messages';
import { BASE, server, withMockServer } from './test-server';

withMockServer();

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, v),
  };
}

const api = createApiClient({
  baseUrl: BASE,
  getAccessToken: () => null,
  refresh: async () => null,
  onSessionExpired: () => {},
  locale: () => 'th',
  client: 'backoffice',
  clientVersion: '0.1.0',
});

describe('createMessages', () => {
  it('loadMessages_usesEtagAndCache', async () => {
    const ifNoneMatch: (string | null)[] = [];
    server.use(
      http.get(`${BASE}/api/v1/public/messages`, ({ request }) => {
        ifNoneMatch.push(request.headers.get('If-None-Match'));
        if (request.headers.get('If-None-Match') === '"v1-th"') {
          return new HttpResponse(null, { status: 304 });
        }
        return HttpResponse.json(
          { status: 'C', data: { version: 1, locale: 'th', messages: { 'success.saved': 'บันทึกแล้ว' } } },
          { headers: { ETag: '"v1-th"' } },
        );
      }),
    );
    const storage = memoryStorage();
    const first = createMessages(api, storage);
    expect(await first.loadMessages('th')).toEqual({ 'success.saved': 'บันทึกแล้ว' });
    // A new page load reads the cache and revalidates with the stored ETag.
    const second = createMessages(api, storage);
    expect(await second.loadMessages('th')).toEqual({ 'success.saved': 'บันทึกแล้ว' });
    expect(ifNoneMatch).toEqual([null, '"v1-th"']);
    expect(second.msg('success.saved')).toBe('บันทึกแล้ว');
  });

  it('msg_formatsArgs_missingKeyReturnsKey', async () => {
    server.use(
      http.get(`${BASE}/api/v1/public/messages`, () =>
        HttpResponse.json({
          status: 'C',
          data: {
            version: 2,
            locale: 'en',
            messages: { 'error.ACCOUNT_LOCKED': 'Try again in {0} minutes' },
          },
        }),
      ),
    );
    const messages = createMessages(api, memoryStorage());
    await messages.loadMessages('en');
    expect(messages.msg('error.ACCOUNT_LOCKED', [15])).toBe('Try again in 15 minutes');
    expect(messages.msg('no.such.key')).toBe('no.such.key');
  });

  it('msg_fillsNamedPlaceholdersFromBeanValidation', async () => {
    server.use(
      http.get(`${BASE}/api/v1/public/messages`, () =>
        HttpResponse.json({
          status: 'C',
          data: {
            version: 3,
            locale: 'en',
            messages: { 'validation.maxLength': 'At most {max} characters.' },
          },
        }),
      ),
    );
    const messages = createMessages(api, memoryStorage());
    await messages.loadMessages('en');
    expect(messages.msg('validation.maxLength', { max: 120 })).toBe('At most 120 characters.');
  });

  it('msg_rulesOnlyTheFormsHave_comeFromHere_unlessTheServerHasAText', async () => {
    const answer = (messages: Record<string, string>) =>
      server.use(
        http.get(`${BASE}/api/v1/public/messages`, () =>
          HttpResponse.json({ status: 'C', data: { version: 4, locale: 'en', messages } }),
        ),
      );
    const messages = createMessages(api, memoryStorage());
    expect(messages.msg('validation.pattern.personName')).toContain('ตัวอักษร');
    answer({});
    await messages.loadMessages('en');
    expect(messages.msg('validation.pattern.personName')).toContain('letters');
    answer({ 'validation.pattern.personName': 'From the server' });
    await messages.loadMessages('en');
    expect(messages.msg('validation.pattern.personName')).toBe('From the server');
  });
});
