import type {
  AdminDashboardData,
  ApiResponse,
  ArchiveEntityType,
  ArchivedRecord,
  AuditLog,
  AuthUser,
  ClientDashboardData,
  ClientDocument,
  ClientSummary,
  ComplianceTask,
  LoginResponse,
  MySettingsData,
  NotificationFeed,
  ProfileChangeRequest,
  ProfileUpdateResult,
  StaffDashboardData,
  SuperAdminDashboardData,
  TaxFiling,
  TaxFormType,
  UserRole,
  UserSummary,
} from '../types';
import { getCurrentFiscalYear } from '../utils/format';

const TOKEN_KEY = 'dv_auth_token';

type UnauthorizedListener = () => void;
let onUnauthorizedHandler: UnauthorizedListener | null = null;

export const setUnauthorizedHandler = (handler: UnauthorizedListener | null) => {
  onUnauthorizedHandler = handler;
};

export const getStoredToken = (): string | null => localStorage.getItem(TOKEN_KEY);

export const setStoredToken = (token: string | null) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && !path.startsWith('/auth/login')) {
    setStoredToken(null);
    onUnauthorizedHandler?.();
  }

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !payload?.success) {
    throw new Error(payload?.message || `Request failed (${response.status})`);
  }

  return payload.data;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<AuthUser>('/auth/me'),

  // Role Dashboards
  getClientDashboard: (fiscalYear = getCurrentFiscalYear()) =>
    request<ClientDashboardData>(`/dashboard/client?fiscalYear=${fiscalYear}`),
  getStaffDashboard: (fiscalYear = getCurrentFiscalYear()) =>
    request<StaffDashboardData>(`/dashboard/staff?fiscalYear=${fiscalYear}`),
  getAdminDashboard: (fiscalYear = getCurrentFiscalYear()) =>
    request<AdminDashboardData>(`/dashboard/admin?fiscalYear=${fiscalYear}`),
  getSuperAdminDashboard: (fiscalYear = getCurrentFiscalYear()) =>
    request<SuperAdminDashboardData>(`/dashboard/superadmin?fiscalYear=${fiscalYear}`),

  // Clients
  getClients: () => request<ClientSummary[]>('/clients'),
  updateClient: (
    clientId: number,
    body: {
      companyName: string;
      tinNumber: string;
      rdoCode: string;
      industry?: string | null;
      businessAddress?: string | null;
      contactPerson?: string | null;
      contactEmail?: string | null;
      contactPhone?: string | null;
      taxClassification: string;
      assignedStaffId?: number | null;
      assignedAdminId?: number | null;
      complianceRate: number;
      status: string;
    },
  ) =>
    request<ClientSummary>(`/clients/${clientId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  assignStaff: (clientId: number, staffUserId: number | null) =>
    request<unknown>(`/clients/${clientId}/assign-staff`, {
      method: 'PATCH',
      body: JSON.stringify({ staffUserId }),
    }),

  // Filings & Submissions
  getFilings: (fiscalYear?: number, status?: string) => {
    const params = new URLSearchParams();
    if (fiscalYear) params.set('fiscalYear', String(fiscalYear));
    if (status) params.set('status', status);
    const qs = params.toString();
    return request<TaxFiling[]>(`/submissions${qs ? `?${qs}` : ''}`);
  },
  getTaxForms: () => request<TaxFormType[]>('/submissions/tax-forms'),
  createFiling: (body: {
    clientId: number;
    taxFormTypeId: number;
    fiscalYear: number;
    periodLabel: string;
    dueDate: string;
    taxDueAmount: number;
    status: string;
    remarks?: string;
  }) =>
    request<TaxFiling>('/submissions', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateFilingStatus: (
    filingId: number,
    body: { status: string; referenceNumber?: string; remarks?: string },
  ) =>
    request<TaxFiling>(`/submissions/${filingId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Tasks & Requests
  getTasks: () => request<ComplianceTask[]>('/tasks'),
  createTask: (body: {
    clientId: number;
    title: string;
    description?: string;
    category: string;
    priority: string;
    dueDate: string;
  }) =>
    request<ComplianceTask>('/tasks', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  toggleTask: (taskId: number, completed: boolean) =>
    request<ComplianceTask>(`/tasks/${taskId}/toggle?completed=${completed}`, {
      method: 'PATCH',
    }),

  // Documents
  getDocuments: () => request<ClientDocument[]>('/documents'),
  uploadDocumentRecord: (body: {
    clientId?: number;
    fileName: string;
    category: string;
    fileSizeBytes?: number;
    mimeType?: string;
  }) =>
    request<ClientDocument>('/documents', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateDocumentStatus: (documentId: number, status: string) =>
    request<unknown>(`/documents/${documentId}/status?status=${encodeURIComponent(status)}`, {
      method: 'PATCH',
    }),

  // Users & Governance
  getUsers: (role?: UserRole) => request<UserSummary[]>(`/users${role ? `?role=${role}` : ''}`),
  createUser: (body: {
    email: string;
    password: string;
    fullName: string;
    role: UserRole;
    phone?: string;
    department?: string;
    companyName?: string;
    tinNumber?: string;
    rdoCode?: string;
  }) =>
    request<UserSummary>('/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  toggleUserStatus: (userId: number, isActive: boolean) =>
    request<unknown>(`/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
  updateUser: (
    userId: number,
    body: {
      email: string;
      fullName: string;
      role: UserRole;
      phone?: string | null;
      department?: string | null;
      isActive: boolean;
      newPassword?: string;
    },
  ) =>
    request<UserSummary>(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  getAuditLogs: (take = 50) => request<AuditLog[]>(`/auditlogs?take=${take}`),

  // Notifications
  getNotifications: (take = 100) => request<NotificationFeed>(`/notifications?take=${take}`),
  setNotificationRead: (notificationId: number, isRead: boolean) =>
    request<unknown>(`/notifications/${notificationId}/read?isRead=${isRead}`, {
      method: 'PATCH',
    }),
  markAllNotificationsRead: () =>
    request<unknown>('/notifications/mark-all-read', {
      method: 'PATCH',
    }),

  // Settings & Profile Change Approvals
  getMySettings: () => request<MySettingsData>('/settings/profile'),
  updateMyProfile: (body: {
    fullName: string;
    phone?: string | null;
    department?: string | null;
    companyName?: string | null;
    rdoCode?: string | null;
    industry?: string | null;
    businessAddress?: string | null;
    contactPerson?: string | null;
    contactPhone?: string | null;
  }) =>
    request<ProfileUpdateResult>('/settings/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  getProfileChangeRequests: (status?: string) =>
    request<ProfileChangeRequest[]>(
      `/settings/change-requests${status ? `?status=${encodeURIComponent(status)}` : ''}`,
    ),
  reviewProfileChangeRequest: (
    requestId: number,
    body: { approve: boolean; reviewNotes?: string },
  ) =>
    request<ProfileChangeRequest>(`/settings/change-requests/${requestId}/review`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Archive & Emergency Recovery
  getArchivedRecords: (entityType?: ArchiveEntityType) =>
    request<ArchivedRecord[]>(`/archive${entityType ? `?entityType=${entityType}` : ''}`),
  archiveItem: (body: { entityType: ArchiveEntityType; entityId: number; reason?: string }) =>
    request<unknown>('/archive', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  restoreArchivedItem: (body: { entityType: ArchiveEntityType; entityId: number }) =>
    request<unknown>('/archive/restore', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};
