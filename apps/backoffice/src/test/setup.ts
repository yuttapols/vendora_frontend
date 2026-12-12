import { cleanup } from '@testing-library/react';
import { popup } from '@vendora/ui';
import { afterEach } from 'vitest';
import '../lib/i18n';

afterEach(() => {
  cleanup();
  popup.closeAll(); // a popup outlives the page that opened it
});
