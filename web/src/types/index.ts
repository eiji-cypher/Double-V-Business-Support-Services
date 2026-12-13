export type UserRole = 'SuperAdmin' | 'Admin' | 'Staff' | 'Client';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
}

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  department?: string | null;
  avatarInitials: string;
  clientId?: number | null;
  companyName?: string | null;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

export interface ClientSummary {
  id: number;
  userId: number;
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
  assignedStaffName?: string | null;
  assignedAdminId?: number | null;
  assignedAdminName?: string | null;
  complianceRate: number;
  status: string;
  filedCount: number;
  upcomingCount: number;
  actionRequiredCount: number;
  openRequestsCount: number;
}

export interface TimelineItem {
  id: number;
  monthNumber: number;
  monthLabel: string;
  status: string;
  dueLabel?: string | null;
}

export interface TaxFormType {
  id: number;
  formCode: string;
  formName: string;
  frequency: string;
  defaultDueDay: number;
  description?: string | null;
  isActive: boolean;
}

export interface TaxFiling {
  id: number;
  clientId: number;
  companyName: string;
  formCode: string;
  formName: string;
  displayTitle: string;
  fiscalYear: number;
  periodLabel: string;
  dueDate: string;
  submittedAt?: string | null;
  status: string;
  referenceNumber?: string | null;
  taxDueAmount: number;
  preparedByName?: string | null;
  approvedByName?: string | null;
  remarks?: string | null;
}

export interface ComplianceTask {
  id: number;
  clientId: number;
  companyName: string;
  title: string;
  description?: string | null;
  category: string;
  priority: string;
  status: string;
  dueDate: string;
  assignedToName?: string | null;
  isCompleted: boolean;
  completedAt?: string | null;
}

export interface ClientDocument {
  id: number;
  clientId: number;
  companyName: string;
  taxFilingId?: number | null;
  fileName: string;
  category: string;
  fileSizeBytes: number;
  status: string;
  uploadedByName?: string | null;
  uploadedAt: string;
}

export interface UserSummary {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string | null;
  department?: string | null;
  avatarInitials: string;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface AuditLog {
  id: number;
  userEmail?: string | null;
  userRole?: string | null;
  action: string;
  entityName: string;
  entityId?: string | null;
  details?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export interface ClientDashboardData {
  client: ClientSummary;
  fiscalYear: number;
  complianceRate: number;
  filedReturnsYtd: number;
  upcomingFilingsCount: number;
  actionRequiredCount: number;
  openRequestsCount: number;
  timeline: TimelineItem[];
  upcomingDeadlines: TaxFiling[];
  myTasks: ComplianceTask[];
  recentSubmissions: TaxFiling[];
}

export interface StaffDashboardData {
  assignedClientsCount: number;
  pendingFilingsCount: number;
  actionRequiredCount: number;
  openTasksCount: number;
  documentsToReviewCount: number;
  assignedClients: ClientSummary[];
  workQueueFilings: TaxFiling[];
  activeTasks: ComplianceTask[];
  recentDocuments: ClientDocument[];
}

export interface AdminDashboardData {
  totalClients: number;
  averageComplianceRate: number;
  totalFiledReturns: number;
  pendingFilings: number;
  actionRequiredFilings: number;
  openClientRequests: number;
  clients: ClientSummary[];
  approvalQueue: TaxFiling[];
  escalatedTasks: ComplianceTask[];
  staffMembers: UserSummary[];
}

export interface SuperAdminDashboardData {
  totalUsers: number;
  activeUsers: number;
  totalClients: number;
  averageComplianceRate: number;
  totalFiledReturns: number;
  actionRequiredFilings: number;
  roleDistribution: Record<string, number>;
  users: UserSummary[];
  taxFormCatalog: TaxFormType[];
  recentAuditLogs: AuditLog[];
}
