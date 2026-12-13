import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { resolveLayout } from './layouts/layoutRegistry';
import { ClientDashboard } from './features/dashboards/ClientDashboard';
import { StaffDashboard } from './features/dashboards/StaffDashboard';
import { AdminDashboard } from './features/dashboards/AdminDashboard';
import { SuperAdminDashboard } from './features/dashboards/SuperAdminDashboard';
import { SharedWorkspaceViews } from './features/workspace/SharedWorkspaceViews';
import { AccountSettingsView } from './features/settings/AccountSettingsView';
import { ProfileApprovalsView } from './features/approvals/ProfileApprovalsView';
import { NotificationsView } from './features/notifications/NotificationsView';
import { ArchiveRecoveryView } from './features/archive/ArchiveRecoveryView';

const AuthenticatedPortal: React.FC = () => {
  const { user, isLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [notifRefreshTick, setNotifRefreshTick] = useState(0);

  const bumpNotifications = () => setNotifRefreshTick((n) => n + 1);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-canvas text-sm font-semibold text-slate-500">
        Loading Double V Tax Compliance Portal...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const LayoutShell = resolveLayout('doublev-portal');

  const renderActiveContent = () => {
    if (activeTab === 'settings') {
      return <AccountSettingsView onDataChanged={bumpNotifications} />;
    }
    if (activeTab === 'notifications') {
      return <NotificationsView onDataChanged={bumpNotifications} />;
    }
    if (activeTab === 'profile-approvals' && (user.role === 'Admin' || user.role === 'SuperAdmin')) {
      return <ProfileApprovalsView onDataChanged={bumpNotifications} />;
    }
    if (activeTab === 'archive' && (user.role === 'Admin' || user.role === 'SuperAdmin')) {
      return <ArchiveRecoveryView onDataChanged={bumpNotifications} />;
    }

    if (activeTab === 'dashboard') {
      switch (user.role) {
        case 'SuperAdmin':
          return (
            <SuperAdminDashboard
              userName={user.fullName}
              onNavigateTab={setActiveTab}
              onDataChanged={bumpNotifications}
            />
          );
        case 'Admin':
          return (
            <AdminDashboard
              userName={user.fullName}
              onNavigateTab={setActiveTab}
              onDataChanged={bumpNotifications}
            />
          );
        case 'Staff':
          return (
            <StaffDashboard
              userName={user.fullName}
              onNavigateTab={setActiveTab}
              onDataChanged={bumpNotifications}
            />
          );
        case 'Client':
        default:
          return <ClientDashboard onNavigateTab={setActiveTab} searchQuery={searchQuery} />;
      }
    }

    return (
      <SharedWorkspaceViews
        tabId={activeTab}
        user={user}
        searchQuery={searchQuery}
        onDataChanged={bumpNotifications}
      />
    );
  };

  return (
    <LayoutShell
      user={user}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={() => {
        setActiveTab('dashboard');
        logout();
      }}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      notificationRefreshTick={notifRefreshTick}
    >
      {renderActiveContent()}
    </LayoutShell>
  );
};

export const App: React.FC = () => (
  <AuthProvider>
    <AuthenticatedPortal />
  </AuthProvider>
);

export default App;
