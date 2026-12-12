import { popup } from '@vendora/ui/popup';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// The real module throws outside a Server Component build.
vi.mock('server-only', () => ({}));

// Backend texts (app_messages) are not loaded in tests: msg() answers with the key, and nothing hits the network.
vi.stubGlobal('fetch', async () => Response.json({ status: 'C', data: { messages: {} } }));

afterEach(() => {
  cleanup();
  popup.closeAll(); // a popup outlives the page that opened it
});
