import React, { useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { PortalShell } from './layouts/PortalShell';
import { ROLE_PORTAL_CONFIG, TAB_TO_PATH } from './config/navigation';
import { ClientDashboard } from './features/dashboards/ClientDashboard';
import { StaffDashboard } from './features/dashboards/StaffDashboard';
import { AdminDashboard } from './features/dashboards/AdminDashboard';
import { SuperAdminDashboard } from './features/dashboards/SuperAdminDashboard';
import { SubmissionsView } from './features/workspace/SubmissionsView';
import { TasksView } from './features/workspace/TasksView';
import { DocumentsView } from './features/workspace/DocumentsView';
import { ClientsDirectoryView } from './features/workspace/ClientsDirectoryView';
import { UsersDirectoryView } from './features/workspace/UsersDirectoryView';
import { AuditLogsView, SupportView, TaxFormsView } from './features/workspace/GovernanceViews';
import { AccountSettingsView } from './features/settings/AccountSettingsView';
import { ProfileApprovalsView } from './features/approvals/ProfileApprovalsView';
import { NotificationsView } from './features/notifications/NotificationsView';
import { ArchiveRecoveryView } from './features/archive/ArchiveRecoveryView';

const AuthenticatedPortal: React.FC = () => {
  const { user, isLoading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [notifRefreshTick, setNotifRefreshTick] = useState(0);

  const bumpNotifications = () => setNotifRefreshTick((n) => n + 1);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-canvas text-sm text-ink-muted">
        Loading Double V Tax Compliance Portal…
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const config = ROLE_PORTAL_CONFIG[user.role];
  const navigateTab = (tabId: string) => {
    navigate(TAB_TO_PATH[tabId] || '/');
  };

  const activeNav = config.sidebarItems.find((item) =>
    item.path === '/'
      ? location.pathname === '/'
      : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`),
  );

  const pageTitle =
    location.pathname === '/notifications'
      ? 'Notifications'
      : activeNav?.label || config.workspaceLabel;

  const isAdminOrAbove = user.role === 'Admin' || user.role === 'SuperAdmin';
  const isSuperAdmin = user.role === 'SuperAdmin';

  const renderHome = () => {
    switch (user.role) {
      case 'SuperAdmin':
        return (
          <SuperAdminDashboard
            userName={user.fullName}
            searchQuery={searchQuery}
            onNavigateTab={navigateTab}
            onDataChanged={bumpNotifications}
          />
        );
      case 'Admin':
        return (
          <AdminDashboard
            userName={user.fullName}
            searchQuery={searchQuery}
            onNavigateTab={navigateTab}
            onDataChanged={bumpNotifications}
          />
        );
      case 'Staff':
        return (
          <StaffDashboard
            userName={user.fullName}
            searchQuery={searchQuery}
            onNavigateTab={navigateTab}
            onDataChanged={bumpNotifications}
          />
        );
      case 'Client':
      default:
        return (
          <ClientDashboard
            searchQuery={searchQuery}
            onNavigateTab={navigateTab}
            onDataChanged={bumpNotifications}
          />
        );
    }
  };

  return (
    <PortalShell
      user={user}
      activePath={location.pathname}
      pageTitle={pageTitle}
      onNavigate={(path) => navigate(path)}
      onLogout={() => {
        navigate('/');
        logout();
      }}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      notificationRefreshTick={notifRefreshTick}
    >
      <Routes>
        <Route path="/" element={renderHome()} />
        <Route
          path="/submissions"
          element={
            <SubmissionsView
              mode="submissions"
              user={user}
              searchQuery={searchQuery}
              onDataChanged={bumpNotifications}
            />
          }
        />
        <Route
          path="/compliance"
          element={
            <SubmissionsView
              mode="compliance"
              user={user}
              searchQuery={searchQuery}
              onDataChanged={bumpNotifications}
            />
          }
        />
        <Route
          path="/reports"
          element={
            <SubmissionsView
              mode="reports"
              user={user}
              searchQuery={searchQuery}
              onDataChanged={bumpNotifications}
            />
          }
        />
        <Route
          path="/calendar"
          element={
            <SubmissionsView
              mode="calendar"
              user={user}
              searchQuery={searchQuery}
              onDataChanged={bumpNotifications}
            />
          }
        />
        <Route
          path="/tasks"
          element={
            <TasksView
              user={user}
              searchQuery={searchQuery}
              onDataChanged={bumpNotifications}
            />
          }
        />
        <Route
          path="/documents"
          element={
            <DocumentsView
              user={user}
              searchQuery={searchQuery}
              onDataChanged={bumpNotifications}
            />
          }
        />
        <Route
          path="/clients"
          element={
            <ClientsDirectoryView
              user={user}
              searchQuery={searchQuery}
              onDataChanged={bumpNotifications}
            />
          }
        />
        <Route
          path="/profile"
          element={
            <ClientsDirectoryView
              user={user}
              searchQuery={searchQuery}
              onDataChanged={bumpNotifications}
            />
          }
        />
        <Route
          path="/users"
          element={
            isAdminOrAbove ? (
              <UsersDirectoryView
                user={user}
                searchQuery={searchQuery}
                onDataChanged={bumpNotifications}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/approvals"
          element={
            isAdminOrAbove ? (
              <ProfileApprovalsView
                searchQuery={searchQuery}
                onDataChanged={bumpNotifications}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/archive"
          element={
            isAdminOrAbove ? (
              <ArchiveRecoveryView
                searchQuery={searchQuery}
                onDataChanged={bumpNotifications}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/forms"
          element={
            isSuperAdmin ? (
              <TaxFormsView searchQuery={searchQuery} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/audit"
          element={
            isSuperAdmin ? (
              <AuditLogsView searchQuery={searchQuery} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/notifications"
          element={
            <NotificationsView
              searchQuery={searchQuery}
              onDataChanged={bumpNotifications}
            />
          }
        />
        <Route
          path="/settings"
          element={<AccountSettingsView onDataChanged={bumpNotifications} />}
        />
        <Route path="/support" element={<SupportView />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PortalShell>
  );
};

export const App: React.FC = () => <AuthenticatedPortal />;

export default App;
