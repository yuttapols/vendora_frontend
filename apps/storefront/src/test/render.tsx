import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import { allMessages } from '../i18n/messages';

export function renderTh(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="th" messages={allMessages.th} timeZone="Asia/Bangkok">
      {ui}
    </NextIntlClientProvider>,
  );
}
