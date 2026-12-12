import { unwrap, type components } from '@vendora/api-client';
import { api } from '../../lib/api';

export type Staff = components['schemas']['StaffDto'];
export type InviteStaff = components['schemas']['InviteStaffRequest'];
export type PatchStaff = components['schemas']['PatchStaffRequest'];

export async function listStaff(): Promise<Staff[]> {
  return unwrap(await api.GET('/api/v1/admin/staff')) ?? [];
}

export async function inviteStaff(body: InviteStaff): Promise<Staff | undefined> {
  return unwrap(await api.POST('/api/v1/admin/staff/invite', { body }));
}

export async function patchStaff(id: number, body: PatchStaff): Promise<Staff | undefined> {
  return unwrap(await api.PATCH('/api/v1/admin/staff/{id}', { params: { path: { id } }, body }));
}

export async function resendInvite(id: number): Promise<void> {
  await api.POST('/api/v1/admin/staff/{id}/resend-invite', { params: { path: { id } } });
}
