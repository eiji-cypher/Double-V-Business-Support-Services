import type { UserRole } from '../types';

export type NavIconKey =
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

export interface NavItem {
  id: string;
  path: string;
  label: string;
  icon: NavIconKey;
  group: 'Workspace' | 'Governance' | 'Account';
}

export interface RolePortalConfig {
  workspaceLabel: string;
  brandSubtitle: string;
  sidebarItems: NavItem[];
}

export const TAB_TO_PATH: Record<string, string> = {
  dashboard: '/',
  compliance: '/compliance',
  submissions: '/submissions',
  documents: '/documents',
  tasks: '/tasks',
  calendar: '/calendar',
  reports: '/reports',
  profile: '/profile',
  clients: '/clients',
  users: '/users',
  forms: '/forms',
  audit: '/audit',
  'profile-approvals': '/approvals',
  archive: '/archive',
  notifications: '/notifications',
  settings: '/settings',
  support: '/support',
};

export const ROLE_PORTAL_CONFIG: Record<UserRole, RolePortalConfig> = {
  Client: {
    workspaceLabel: 'Client workspace',
    brandSubtitle: 'Advisory & Tax Services',
    sidebarItems: [
      { id: 'dashboard', path: '/', label: 'Overview', icon: 'dashboard', group: 'Workspace' },
      { id: 'submissions', path: '/submissions', label: 'Tax filings', icon: 'submissions', group: 'Workspace' },
      { id: 'calendar', path: '/calendar', label: 'BIR calendar', icon: 'calendar', group: 'Workspace' },
      { id: 'documents', path: '/documents', label: 'Documents', icon: 'documents', group: 'Workspace' },
      { id: 'tasks', path: '/tasks', label: 'Tasks & requests', icon: 'tasks', group: 'Workspace' },
      { id: 'reports', path: '/reports', label: 'Compliance reports', icon: 'reports', group: 'Workspace' },
      { id: 'profile', path: '/profile', label: 'Company profile', icon: 'profile', group: 'Account' },
      { id: 'settings', path: '/settings', label: 'Account settings', icon: 'settings', group: 'Account' },
      { id: 'support', path: '/support', label: 'Support', icon: 'support', group: 'Account' },
    ],
  },
  Staff: {
    workspaceLabel: 'Compliance workbench',
    brandSubtitle: 'Tax Compliance Operations',
    sidebarItems: [
      { id: 'dashboard', path: '/', label: 'Workbench', icon: 'dashboard', group: 'Workspace' },
      { id: 'clients', path: '/clients', label: 'Assigned clients', icon: 'clients', group: 'Workspace' },
      { id: 'submissions', path: '/submissions', label: 'BIR filing queue', icon: 'submissions', group: 'Workspace' },
      { id: 'documents', path: '/documents', label: 'Document review', icon: 'documents', group: 'Workspace' },
      { id: 'tasks', path: '/tasks', label: 'Client requests', icon: 'tasks', group: 'Workspace' },
      { id: 'calendar', path: '/calendar', label: 'BIR calendar', icon: 'calendar', group: 'Workspace' },
      { id: 'settings', path: '/settings', label: 'Account settings', icon: 'settings', group: 'Account' },
    ],
  },
  Admin: {
    workspaceLabel: 'Admin operations',
    brandSubtitle: 'Tax Operations Management',
    sidebarItems: [
      { id: 'dashboard', path: '/', label: 'Operations overview', icon: 'dashboard', group: 'Workspace' },
      { id: 'clients', path: '/clients', label: 'Client directory', icon: 'clients', group: 'Workspace' },
      { id: 'submissions', path: '/submissions', label: 'Approvals & filings', icon: 'approvals', group: 'Workspace' },
      { id: 'tasks', path: '/tasks', label: 'Tasks & escalations', icon: 'tasks', group: 'Workspace' },
      { id: 'documents', path: '/documents', label: 'Document vault', icon: 'documents', group: 'Workspace' },
      { id: 'calendar', path: '/calendar', label: 'BIR calendar', icon: 'calendar', group: 'Workspace' },
      { id: 'profile-approvals', path: '/approvals', label: 'Profile approvals', icon: 'profileApprovals', group: 'Governance' },
      { id: 'archive', path: '/archive', label: 'Archive & recovery', icon: 'archive', group: 'Governance' },
      { id: 'users', path: '/users', label: 'Staff & team', icon: 'users', group: 'Governance' },
      { id: 'settings', path: '/settings', label: 'Account settings', icon: 'settings', group: 'Account' },
    ],
  },
  SuperAdmin: {
    workspaceLabel: 'Executive governance',
    brandSubtitle: 'Executive & Governance',
    sidebarItems: [
      { id: 'dashboard', path: '/', label: 'Governance overview', icon: 'dashboard', group: 'Workspace' },
      { id: 'clients', path: '/clients', label: 'Client organizations', icon: 'clients', group: 'Workspace' },
      { id: 'submissions', path: '/submissions', label: 'Firm tax filings', icon: 'submissions', group: 'Workspace' },
      { id: 'documents', path: '/documents', label: 'Document vault', icon: 'documents', group: 'Workspace' },
      { id: 'tasks', path: '/tasks', label: 'Tasks & requests', icon: 'tasks', group: 'Workspace' },
      { id: 'calendar', path: '/calendar', label: 'BIR calendar', icon: 'calendar', group: 'Workspace' },
      { id: 'users', path: '/users', label: 'User management', icon: 'users', group: 'Governance' },
      { id: 'profile-approvals', path: '/approvals', label: 'Profile approvals', icon: 'profileApprovals', group: 'Governance' },
      { id: 'forms', path: '/forms', label: 'BIR form catalog', icon: 'forms', group: 'Governance' },
      { id: 'archive', path: '/archive', label: 'Archive & recovery', icon: 'archive', group: 'Governance' },
      { id: 'audit', path: '/audit', label: 'Security audit logs', icon: 'audit', group: 'Governance' },
      { id: 'settings', path: '/settings', label: 'Account settings', icon: 'settings', group: 'Account' },
    ],
  },
};
