import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../../app/router';
import i18n from '../../lib/i18n';

describe('UiKit', () => {
  const missing = vi.fn();
  beforeEach(() => {
    missing.mockClear();
    i18n.options.saveMissing = true;
    i18n.on('missingKey', missing);
  });
  afterEach(() => {
    i18n.off('missingKey', missing);
    i18n.options.saveMissing = false;
  });

  it.each([
    ['/ui-kit', 'หน้าตัวอย่าง', 'ออเดอร์ล่าสุด'],
    ['/ui-kit/foundation', 'สีและตัวอักษร', 'พื้นหลัง'],
    ['/ui-kit/controls', 'ปุ่ม ป้าย และฟอร์ม', 'ปุ่ม'],
    ['/ui-kit/states/loading', 'กำลังโหลด', undefined],
    ['/ui-kit/states/empty', 'ยังไม่มีข้อมูล', 'ยังไม่มีออเดอร์'],
  ])('%s_withoutLogin_showsThePageWithEveryText', async (path, title, content) => {
    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
    expect(await screen.findByRole('heading', { level: 1, name: title }, { timeout: 5000 })).toBeTruthy();
    if (content) expect(await screen.findByText(content)).toBeTruthy();
    expect(missing.mock.calls.map((c) => `${c[1]}:${c[2]}`)).toEqual([]);
  });
});
