import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { resolveLayout } from './layouts/layoutRegistry';
import { ClientDashboard } from './features/dashboards/ClientDashboard';
import { StaffDashboard } from './features/dashboards/StaffDashboard';
import { AdminDashboard } from './features/dashboards/AdminDashboard';
import { SuperAdminDashboard } from './features/dashboards/SuperAdminDashboard';
import { SharedWorkspaceViews } from './features/workspace/SharedWorkspaceViews';

const AuthenticatedPortal: React.FC = () => {
  const { user, isLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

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

  const renderRoleDashboard = () => {
    switch (user.role) {
      case 'SuperAdmin':
        return <SuperAdminDashboard userName={user.fullName} onNavigateTab={setActiveTab} />;
      case 'Admin':
        return <AdminDashboard userName={user.fullName} onNavigateTab={setActiveTab} />;
      case 'Staff':
        return <StaffDashboard userName={user.fullName} onNavigateTab={setActiveTab} />;
      case 'Client':
      default:
        return <ClientDashboard onNavigateTab={setActiveTab} searchQuery={searchQuery} />;
    }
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
    >
      {activeTab === 'dashboard' ? (
        renderRoleDashboard()
      ) : (
        <SharedWorkspaceViews tabId={activeTab} user={user} searchQuery={searchQuery} />
      )}
    </LayoutShell>
  );
};

export const App: React.FC = () => (
  <AuthProvider>
    <AuthenticatedPortal />
  </AuthProvider>
);

export default App;
