import { ApiError } from '@vendora/api-client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as consoleApi from './api';
import { AuditLogPage } from './AuditLogPage';

vi.mock('./api', async (orig) => ({
  ...(await orig<typeof import('./api')>()),
  listAuditLogs: vi.fn(),
}));

const log = (id: number, action: string) => ({
  id,
  companyId: 7,
  actorType: 'SUPER_ADMIN',
  actorId: 1,
  action,
  entityType: 'COMPANY',
  entityId: 7,
  ip: '10.0.0.1',
  createdAt: '2026-12-12T03:00:00Z',
});

describe('AuditLogPage', () => {
  beforeEach(() => {
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('SUPER_ADMIN') });
  });

  it('audit_loadMoreAppendsUsingCursor', async () => {
    const user = userEvent.setup();
    vi.mocked(consoleApi.listAuditLogs)
      .mockResolvedValueOnce({
        items: [log(3, 'COMPANY_SUSPENDED'), log(2, 'COMPANY_CREATED')],
        nextCursor: 'c1',
      })
      .mockResolvedValueOnce({ items: [log(1, 'OWNER_PASSWORD_RESET')] });
    renderRoute(<AuditLogPage />, { path: '/console/audit', at: '/console/audit?companyId=7' });

    const list = await screen.findByRole('table', { name: 'รายการบันทึก' });
    expect(within(list).getAllByRole('row')).toHaveLength(3); // header + 2
    expect(consoleApi.listAuditLogs).toHaveBeenNthCalledWith(1, { companyId: 7 });

    await user.click(screen.getByRole('button', { name: 'โหลดเพิ่ม' }));
    await waitFor(() => expect(within(list).getAllByRole('row')).toHaveLength(4));
    expect(consoleApi.listAuditLogs).toHaveBeenNthCalledWith(2, { companyId: 7, cursor: 'c1' });
    expect(within(list).getByText('COMPANY_SUSPENDED')).toBeTruthy();
    expect(within(list).getByText('OWNER_PASSWORD_RESET')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'โหลดเพิ่ม' })).toBeNull();
    expect(screen.getByText('แสดงครบแล้ว')).toBeTruthy();
  });

  it('audit_loadMoreFails_saysSoAndKeepsTheRows', async () => {
    vi.mocked(consoleApi.listAuditLogs)
      .mockResolvedValueOnce({ items: [log(3, 'COMPANY_SUSPENDED')], nextCursor: 'c1' })
      .mockRejectedValue(new ApiError(503, '503', 'ระบบไม่ว่าง', null));
    renderRoute(<AuditLogPage />, { path: '/console/audit', at: '/console/audit' });
    await userEvent.click(await screen.findByRole('button', { name: 'โหลดเพิ่ม' }));
    expect((await screen.findByRole('alert')).textContent).toContain('ระบบไม่ว่าง');
    expect(screen.getByText('COMPANY_SUSPENDED')).toBeTruthy();
  });

  it('audit_filteredRequestFails_filterCanStillBeCleared', async () => {
    vi.mocked(consoleApi.listAuditLogs).mockRejectedValue(new ApiError(503, '503', 'ระบบไม่ว่าง', null));
    renderRoute(<AuditLogPage />, { path: '/console/audit', at: '/console/audit?companyId=7' });
    expect(await screen.findByText('ระบบไม่ว่าง')).toBeTruthy();
    expect((screen.getByLabelText('รหัสร้าน') as HTMLInputElement).value).toBe('7');
    vi.mocked(consoleApi.listAuditLogs).mockResolvedValue({ items: [log(1, 'COMPANY_CREATED')] });
    await userEvent.click(screen.getByRole('button', { name: 'ล้าง' }));
    expect(await screen.findByText('COMPANY_CREATED')).toBeTruthy();
  });
});
