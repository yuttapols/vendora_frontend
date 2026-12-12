import { unwrap, type components } from '@vendora/api-client';
import { api } from '../../lib/api';

type S = components['schemas'];
export type ConsoleDashboard = S['ConsoleDashboardDto'];
export type CompanyRow = S['ConsoleCompanyRow'];
export type CompanyPage = S['PageResponseConsoleCompanyRow'];
export type CompanyDetail = S['ConsoleCompanyDetail'];
export type CompanyAdmin = S['CompanyAdminDto'];
export type CreateCompany = S['ConsoleCreateCompanyRequest'];
export type AdminUser = S['StaffDto'];
export type CreateSuperAdmin = S['CreateSuperAdminRequest'];
export type AuditLog = S['AuditLogDto'];
export type AuditPage = S['CursorResponseAuditLogDto'];
export type ConsoleSystem = S['ConsoleSystemDto'];

export interface CompanyQuery {
  q?: string;
  status?: string;
  shopType?: string;
  page?: number;
}
export interface AuditQuery {
  companyId?: number;
  action?: string;
  cursor?: string;
}

export const PAGE_SIZE = 20;

export const consoleKeys = {
  dashboard: ['console', 'dashboard'] as const,
  companies: (q: CompanyQuery) => ['console', 'companies', q] as const,
  company: (id: number) => ['console', 'company', id] as const,
  users: ['console', 'users'] as const,
  audit: (q: Omit<AuditQuery, 'cursor'>) => ['console', 'audit', q] as const,
  // Separate from audit(): that key holds infinite-query pages, this one a single page.
  companyAudit: (id: number) => ['console', 'company-audit', id] as const,
  system: ['console', 'system'] as const,
};

export async function getDashboard(): Promise<ConsoleDashboard | undefined> {
  return unwrap(await api.GET('/api/v1/console/dashboard'));
}

export async function listCompanies(query: CompanyQuery): Promise<CompanyPage | undefined> {
  return unwrap(
    await api.GET('/api/v1/console/companies', { params: { query: { ...query, size: PAGE_SIZE } } }),
  );
}

export async function getCompany(id: number): Promise<CompanyDetail | undefined> {
  return unwrap(await api.GET('/api/v1/console/companies/{id}', { params: { path: { id } } }));
}

export async function createCompany(body: CreateCompany): Promise<CompanyAdmin | undefined> {
  return unwrap(await api.POST('/api/v1/console/companies', { body }));
}

export async function suspendCompany(id: number, reason: string): Promise<void> {
  await api.POST('/api/v1/console/companies/{id}/suspend', { params: { path: { id } }, body: { reason } });
}

export async function activateCompany(id: number): Promise<void> {
  await api.POST('/api/v1/console/companies/{id}/activate', { params: { path: { id } } });
}

export async function resetOwnerPassword(id: number): Promise<void> {
  await api.POST('/api/v1/console/companies/{id}/owner/reset-password', { params: { path: { id } } });
}

export async function listAdmins(): Promise<AdminUser[]> {
  return unwrap(await api.GET('/api/v1/console/users')) ?? [];
}

export async function createAdmin(body: CreateSuperAdmin): Promise<AdminUser | undefined> {
  return unwrap(await api.POST('/api/v1/console/users', { body }));
}

export async function setAdminStatus(
  id: number,
  status: 'ACTIVE' | 'DISABLED',
): Promise<AdminUser | undefined> {
  return unwrap(
    await api.PATCH('/api/v1/console/users/{id}', { params: { path: { id } }, body: { status } }),
  );
}

export async function listAuditLogs(query: AuditQuery): Promise<AuditPage | undefined> {
  return unwrap(await api.GET('/api/v1/console/audit-logs', { params: { query } }));
}

export async function getSystem(): Promise<ConsoleSystem | undefined> {
  return unwrap(await api.GET('/api/v1/console/system'));
}
