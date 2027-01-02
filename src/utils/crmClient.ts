import type {
  CrmActivity,
  CrmAuditItem,
  CrmDashboardData,
  CrmIntegrationItem,
  CrmLead,
  CrmUser,
  CrmWebhookLog,
} from '../types/crm';

const DEFAULT_API_BASE = 'https://digitalzenx-chat-proxy.jaalthariamarendar.workers.dev';
const API_BASE = ((import.meta.env.VITE_CHAT_API_URL ?? '').trim() || DEFAULT_API_BASE).replace(
  /\/+$/,
  '',
);
const TOKEN_KEY = 'dzx_crm_session_token';

export function getCrmToken(): string {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setCrmToken(token: string): void {
  try {
    if (token) window.sessionStorage.setItem(TOKEN_KEY, token);
    else window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export class CrmApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function crmFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getCrmToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) ?? {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };

  if (!res.ok) {
    throw new CrmApiError(data.error || `Request failed (HTTP ${res.status})`, res.status);
  }
  return data;
}

export const crmApi = {
  authStatus: () => crmFetch<{ needsSetup: boolean }>('/api/crm/auth/status'),
  setup: (body: { username: string; password: string; displayName: string }) =>
    crmFetch<{ token: string; expiresAt: string; user: CrmUser }>('/api/crm/auth/setup', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (body: { username: string; password: string }) =>
    crmFetch<{ token: string; expiresAt: string; user: CrmUser }>('/api/crm/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  logout: () => crmFetch<{ ok: boolean }>('/api/crm/auth/logout', { method: 'POST' }),
  me: () => crmFetch<{ user: CrmUser }>('/api/crm/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    crmFetch<{ ok: boolean; message: string }>('/api/crm/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  getUsers: () => crmFetch<{ users: CrmUser[] }>('/api/crm/users'),
  createUser: (body: {
    username: string;
    password: string;
    displayName: string;
    role: 'admin' | 'member';
  }) =>
    crmFetch<{ ok: boolean; id: string }>('/api/crm/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  toggleUser: (id: string, isActive: boolean) =>
    crmFetch<{ ok: boolean }>(`/api/crm/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
  getDashboard: () => crmFetch<CrmDashboardData>('/api/crm/dashboard'),
  getLeads: (params: { q?: string; status?: string; source?: string }) => {
    const qs = new URLSearchParams();
    if (params.q?.trim()) qs.set('q', params.q.trim());
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.source && params.source !== 'all') qs.set('source', params.source);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return crmFetch<{ leads: CrmLead[] }>(`/api/crm/leads${suffix}`);
  },
  getLeadDetail: (id: string) =>
    crmFetch<{ lead: CrmLead; activities: CrmActivity[] }>(
      `/api/crm/leads/${encodeURIComponent(id)}`,
    ),
  createLead: (body: Partial<CrmLead>) =>
    crmFetch<{ lead: CrmLead }>('/api/crm/leads', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateLead: (id: string, body: Partial<CrmLead>) =>
    crmFetch<{ lead: CrmLead }>(`/api/crm/leads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteLead: (id: string) =>
    crmFetch<{ ok: boolean }>(`/api/crm/leads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  addActivity: (leadId: string, type: CrmActivity['activityType'], body: string) =>
    crmFetch<{ activity: CrmActivity }>(`/api/crm/leads/${encodeURIComponent(leadId)}/activities`, {
      method: 'POST',
      body: JSON.stringify({ type, body }),
    }),
  importInquiries: () =>
    crmFetch<{ ok: boolean; imported: number }>('/api/crm/leads/import-inquiries', {
      method: 'POST',
    }),
  getAudits: () => crmFetch<{ audits: CrmAuditItem[] }>('/api/crm/audits'),
  convertAudit: (id: string) =>
    crmFetch<{ ok: boolean; id: string; duplicate: boolean }>(
      `/api/crm/audits/${encodeURIComponent(id)}/convert`,
      { method: 'POST' },
    ),
  getIntegrations: () =>
    crmFetch<{ integrations: CrmIntegrationItem[]; logs: CrmWebhookLog[] }>('/api/crm/integrations'),
};

function sanitizeCsvCell(val: unknown): string {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportLeadsCsv(leads: CrmLead[]): void {
  const header = [
    'Name',
    'Email',
    'Phone',
    'Company',
    'Service',
    'Source',
    'Campaign',
    'Status',
    'Priority',
    'Deal Value (INR)',
    'Follow-up Date',
    'Message',
    'Created At',
  ];
  const rows = leads.map((l) =>
    [
      l.name,
      l.email,
      l.phone,
      l.company,
      l.service,
      l.source,
      l.campaign,
      l.status,
      l.priority,
      l.dealValue,
      l.followUpDate,
      l.message,
      l.createdAt,
    ]
      .map(sanitizeCsvCell)
      .join(','),
  );
  const csv = [header.map(sanitizeCsvCell).join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `digitalzenx-crm-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
