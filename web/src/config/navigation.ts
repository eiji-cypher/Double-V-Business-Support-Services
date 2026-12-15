import type { UserRole } from '../types';

export interface NavItem {
  id: string;
  label: string;
  icon:
    | 'dashboard'
    | 'compliance'
    | 'submissions'
    | 'documents'
    | 'tasks'
    | 'calendar'
    | 'reports'
    | 'profile'
    | 'support'
    | 'clients'
    | 'users'
    | 'forms'
    | 'audit'
    | 'approvals'
    | 'profileApprovals'
    | 'archive'
    | 'settings';
}

export interface RolePortalConfig {
  portalTitle: string;
  workspaceSubtitle: string;
  brandSubtitle: string;
  topTabs: { id: string; label: string }[];
  sidebarItems: NavItem[];
}

export const ROLE_PORTAL_CONFIG: Record<UserRole, RolePortalConfig> = {
  Client: {
    portalTitle: 'Client Tax Compliance Portal',
    workspaceSubtitle: 'Tax Compliance Management  |  Client Workspace',
    brandSubtitle: 'Advisory & Tax Services',
    topTabs: [
      { id: 'dashboard', label: 'Home' },
      { id: 'calendar', label: 'Tax Calendar' },
      { id: 'submissions', label: 'Submissions' },
      { id: 'documents', label: 'Documents' },
      { id: 'tasks', label: 'Tasks' },
      { id: 'reports', label: 'Reports' },
      { id: 'support', label: 'Help' },
    ],
    sidebarItems: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'compliance', label: 'My Compliance', icon: 'compliance' },
      { id: 'submissions', label: 'Submissions', icon: 'submissions' },
      { id: 'documents', label: 'Documents', icon: 'documents' },
      { id: 'tasks', label: 'Tasks & Requests', icon: 'tasks' },
      { id: 'calendar', label: 'Tax Calendar', icon: 'calendar' },
      { id: 'reports', label: 'Reports', icon: 'reports' },
      { id: 'profile', label: 'Client Profile', icon: 'profile' },
      { id: 'settings', label: 'Account Settings', icon: 'settings' },
      { id: 'support', label: 'Support', icon: 'support' },
    ],
  },
  Staff: {
    portalTitle: 'Staff Tax Compliance Workbench',
    workspaceSubtitle: 'Double V Operations  |  Compliance Officer Workspace',
    brandSubtitle: 'Business Support Services',
    topTabs: [
      { id: 'dashboard', label: 'Workbench' },
      { id: 'clients', label: 'Assigned Clients' },
      { id: 'submissions', label: 'Filing Queue' },
      { id: 'documents', label: 'Document Review' },
      { id: 'tasks', label: 'Client Requests' },
      { id: 'calendar', label: 'BIR Calendar' },
    ],
    sidebarItems: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'clients', label: 'Assigned Clients', icon: 'clients' },
      { id: 'submissions', label: 'BIR Filing Queue', icon: 'submissions' },
      { id: 'documents', label: 'Client Documents', icon: 'documents' },
      { id: 'tasks', label: 'Tasks & Requests', icon: 'tasks' },
      { id: 'calendar', label: 'Tax Calendar', icon: 'calendar' },
      { id: 'settings', label: 'Account Settings', icon: 'settings' },
    ],
  },
  Admin: {
    portalTitle: 'Admin Tax Operations Console',
    workspaceSubtitle: 'Double V Management  |  Admin Operations Workspace',
    brandSubtitle: 'Business Support Services',
    topTabs: [
      { id: 'dashboard', label: 'Overview' },
      { id: 'clients', label: 'Clients' },
      { id: 'submissions', label: 'Approvals & Filings' },
      { id: 'profile-approvals', label: 'Profile Approvals' },
      { id: 'archive', label: 'Archive & Recovery' },
      { id: 'calendar', label: 'Tax Calendar' },
    ],
    sidebarItems: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'clients', label: 'Client Directory', icon: 'clients' },
      { id: 'submissions', label: 'Approvals & Filings', icon: 'approvals' },
      { id: 'profile-approvals', label: 'Profile Approvals', icon: 'profileApprovals' },
      { id: 'tasks', label: 'Tasks & Escalations', icon: 'tasks' },
      { id: 'documents', label: 'Document Vault', icon: 'documents' },
      { id: 'archive', label: 'Archive & Recovery', icon: 'archive' },
      { id: 'calendar', label: 'BIR Tax Calendar', icon: 'calendar' },
      { id: 'users', label: 'Staff & Team', icon: 'users' },
      { id: 'settings', label: 'Account Settings', icon: 'settings' },
    ],
  },
  SuperAdmin: {
    portalTitle: 'SuperAdmin Governance Suite',
    workspaceSubtitle: 'Double V Business Support Services  |  Platform Administration',
    brandSubtitle: 'Executive & Governance',
    topTabs: [
      { id: 'dashboard', label: 'Executive Home' },
      { id: 'users', label: 'Users & Roles' },
      { id: 'clients', label: 'All Clients' },
      { id: 'profile-approvals', label: 'Profile Approvals' },
      { id: 'archive', label: 'Archive & Recovery' },
      { id: 'audit', label: 'Audit Logs' },
    ],
    sidebarItems: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'users', label: 'User Management', icon: 'users' },
      { id: 'clients', label: 'Client Organizations', icon: 'clients' },
      { id: 'profile-approvals', label: 'Profile Approvals', icon: 'profileApprovals' },
      { id: 'submissions', label: 'Firm Tax Filings', icon: 'submissions' },
      { id: 'documents', label: 'Document Vault', icon: 'documents' },
      { id: 'tasks', label: 'Tasks & Requests', icon: 'tasks' },
      { id: 'forms', label: 'BIR Form Templates', icon: 'forms' },
      { id: 'archive', label: 'Archive & Recovery', icon: 'archive' },
      { id: 'audit', label: 'Security Audit Logs', icon: 'audit' },
      { id: 'calendar', label: 'BIR Tax Calendar', icon: 'calendar' },
      { id: 'settings', label: 'Account Settings', icon: 'settings' },
    ],
  },
};
