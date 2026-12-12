import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Backend texts (app_messages) are not loaded in tests: msg() answers with the key, and nothing hits the network.
vi.stubGlobal('fetch', async () => Response.json({ status: 'C', data: { messages: {} } }));

afterEach(() => cleanup());
