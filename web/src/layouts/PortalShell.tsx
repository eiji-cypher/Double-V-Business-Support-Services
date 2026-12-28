import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArchiveRestore,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HelpCircle,
  LayoutGrid,
  LogOut,
  MailOpen,
  Menu,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { AuthUser, NotificationFeed } from '../types';
import { ROLE_PORTAL_CONFIG, type NavIconKey, type NavItem } from '../config/navigation';
import { BrandLogo } from '../design-system/components/BrandLogo';
import { api } from '../services/api';
import { formatDateShort } from '../utils/format';
import { useToast } from '../context/ToastContext';

interface PortalShellProps {
  user: AuthUser;
  activePath: string;
  pageTitle: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  notificationRefreshTick?: number;
  children: React.ReactNode;
}

const ICONS: Record<NavIconKey, React.FC<{ className?: string; strokeWidth?: number }>> = {
  dashboard: LayoutGrid,
  compliance: ShieldCheck,
  submissions: FileText,
  documents: FolderOpen,
  tasks: ClipboardCheck,
  calendar: CalendarDays,
  reports: BarChart3,
  profile: Building2,
  support: HelpCircle,
  clients: Building2,
  users: Users,
  forms: FileSpreadsheet,
  audit: ScrollText,
  approvals: CheckCircle2,
  profileApprovals: UserCheck,
  archive: ArchiveRestore,
  settings: Settings,
};

const GROUPS: NavItem['group'][] = ['Workspace', 'Governance', 'Account'];

export const PortalShell: React.FC<PortalShellProps> = ({
  user,
  activePath,
  pageTitle,
  onNavigate,
  onLogout,
  searchQuery,
  onSearchChange,
  notificationRefreshTick = 0,
  children,
}) => {
  const { notify } = useToast();
  const config = ROLE_PORTAL_CONFIG[user.role];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFeed, setNotifFeed] = useState<NotificationFeed>({ unreadCount: 0, items: [] });
  const notifRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const feed = await api.getNotifications(25);
      setNotifFeed(feed);
    } catch {
      // Keep previous notifications on transient network error
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 45000);
    return () => window.clearInterval(timer);
  }, [loadNotifications, notificationRefreshTick]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      await loadNotifications();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to mark notifications read.', 'error');
    }
  };

  const handleToggleNotifRead = async (id: number, currentRead: boolean) => {
    try {
      await api.setNotificationRead(id, !currentRead);
      await loadNotifications();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update notification.', 'error');
    }
  };

  const handleNavClick = (path: string) => {
    onNavigate(path);
    setMobileMenuOpen(false);
  };

  const renderSidebarNav = () => (
    <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4">
      {GROUPS.map((groupName, gIdx) => {
        const items = config.sidebarItems.filter((item) => item.group === groupName);
        if (!items.length) return null;
        return (
          <div key={groupName} className={gIdx > 0 ? 'mt-6' : ''}>
            <div className="px-3 mb-2 text-xs font-medium text-ink-muted">
              {groupName}
            </div>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const Icon = ICONS[item.icon];
                const isActive =
                  item.path === '/'
                    ? activePath === '/'
                    : activePath === item.path || activePath.startsWith(`${item.path}/`);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.path)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative w-full h-9 flex items-center gap-2.5 rounded-lg px-3 text-sm transition-colors duration-150 ease-dv ${
                        isActive
                          ? 'bg-surface-raised text-ink-primary font-medium'
                          : 'text-ink-secondary hover:bg-surface-raised/70 hover:text-ink-primary font-normal'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-brand-navy"
                        />
                      )}
                      <span className="w-4 flex items-center justify-center shrink-0">
                        <Icon
                          className={`w-4 h-4 ${
                            isActive ? 'text-brand-navy' : 'text-ink-muted'
                          }`}
                          strokeWidth={1.5}
                        />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-surface-canvas text-ink-primary">
      {/* Desktop Unified Left Sidebar (256px) */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-surface-card border-r border-surface-border">
        <div className="h-14 px-4 flex items-center border-b border-surface-border">
          <button
            type="button"
            onClick={() => handleNavClick('/')}
            className="text-left w-full rounded-lg"
          >
            <BrandLogo subtitle={config.brandSubtitle} />
          </button>
        </div>

        {renderSidebarNav()}

        <div className="p-3 border-t border-surface-border">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="w-8 h-8 rounded-lg bg-brand-navy text-white text-xs font-medium flex items-center justify-center shrink-0">
              {user.avatarInitials}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[13px] font-medium text-ink-primary truncate">
                {user.fullName}
              </div>
              <div className="text-xs text-ink-muted truncate">{user.role}</div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
              className="p-1.5 rounded-lg text-ink-muted hover:text-status-danger hover:bg-status-dangerBg transition-colors"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/45"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="w-72 max-w-[85vw] bg-surface-card h-full flex flex-col border-r border-surface-border shadow-popover"
          >
            <div className="h-14 px-4 flex items-center justify-between border-b border-surface-border">
              <BrandLogo subtitle={config.brandSubtitle} />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-raised"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="px-4 pt-3">
              <div className="flex items-center rounded-lg border border-surface-border bg-surface-raised px-3 h-9 focus-within:border-brand-navy">
                <Search className="w-4 h-4 text-ink-muted mr-2 shrink-0" strokeWidth={1.5} />
                <input
                  type="search"
                  aria-label="Search compliance records"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search"
                  className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
                />
              </div>
            </div>

            {renderSidebarNav()}

            <div className="p-3 border-t border-surface-border flex items-center justify-between gap-2">
              <div className="min-w-0 leading-tight">
                <div className="text-[13px] font-medium text-ink-primary truncate">
                  {user.fullName}
                </div>
                <div className="text-xs text-ink-muted truncate">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-status-danger hover:bg-status-dangerBg transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Quiet 56px Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-surface-card border-b border-surface-border px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1 rounded-lg text-ink-secondary hover:bg-surface-raised"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[15px] font-semibold text-ink-primary truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Search (Desktop) */}
            <div className="hidden sm:flex items-center w-64 md:w-72 h-9 rounded-lg border border-surface-border bg-surface-raised px-3 transition-colors focus-within:bg-surface-card focus-within:border-brand-navy focus-within:ring-2 focus-within:ring-brand-navy/15">
              <Search className="w-4 h-4 text-ink-muted mr-2 shrink-0" strokeWidth={1.5} />
              <input
                type="search"
                aria-label="Search compliance records"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search"
                className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="text-ink-muted hover:text-ink-primary ml-1"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              )}
            </div>

            {/* Notification Bell Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  loadNotifications();
                }}
                aria-label={`Notifications (${notifFeed.unreadCount} unread)`}
                aria-expanded={notifOpen}
                aria-haspopup="true"
                className="relative h-9 w-9 inline-flex items-center justify-center rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-raised transition-colors"
              >
                <Bell className="w-4 h-4" strokeWidth={1.5} />
                {notifFeed.unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-status-danger text-[10px] font-medium text-white flex items-center justify-center dv-num">
                    {notifFeed.unreadCount > 9 ? '9+' : notifFeed.unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-surface-card border border-surface-border shadow-popover z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-surface-border flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-ink-primary">Notifications</div>
                      <div className="text-xs text-ink-muted dv-num">
                        {notifFeed.unreadCount} unread
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {notifFeed.unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-xs font-medium text-brand-navy hover:underline"
                        >
                          <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Mark all read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onNavigate('/notifications');
                        }}
                        className="text-xs font-medium text-ink-secondary hover:text-ink-primary"
                      >
                        View all
                      </button>
                    </div>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-surface-border">
                    {notifFeed.items.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-ink-muted">
                        No notifications yet.
                      </div>
                    ) : (
                      notifFeed.items.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={`px-4 py-3 flex items-start gap-2.5 transition-colors hover:bg-surface-raised ${
                            !n.isRead ? 'bg-brand-navySoft/35' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (!n.isRead) handleToggleNotifRead(n.id, false);
                              setNotifOpen(false);
                              if (
                                n.category === 'Approval' &&
                                (user.role === 'Admin' || user.role === 'SuperAdmin')
                              ) {
                                onNavigate('/approvals');
                              } else if (
                                n.category === 'Archive' &&
                                (user.role === 'Admin' || user.role === 'SuperAdmin')
                              ) {
                                onNavigate('/archive');
                              } else {
                                onNavigate('/notifications');
                              }
                            }}
                            className="flex-1 text-left min-w-0"
                          >
                            <div className="flex items-center gap-2">
                              {!n.isRead && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-brand-navy shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="text-[13px] font-medium text-ink-primary truncate">
                                {n.title}
                              </span>
                            </div>
                            <p className="text-xs text-ink-secondary mt-0.5 line-clamp-2">
                              {n.message}
                            </p>
                            <div className="mt-1 text-[11px] font-mono text-ink-muted dv-num">
                              {formatDateShort(n.createdAt)} · {n.category}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleNotifRead(n.id, n.isRead)}
                            aria-label={n.isRead ? 'Mark as unread' : 'Mark as read'}
                            title={n.isRead ? 'Mark as unread' : 'Mark as read'}
                            className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-surface-card shrink-0"
                          >
                            <MailOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/settings')}
              aria-label="Account settings"
              className="h-9 px-2.5 rounded-lg inline-flex items-center gap-2 text-sm text-ink-secondary hover:text-ink-primary hover:bg-surface-raised transition-colors"
            >
              <span className="w-6 h-6 rounded-md bg-brand-navy text-white text-[11px] font-medium flex items-center justify-center">
                {user.avatarInitials}
              </span>
              <span className="hidden md:inline text-[13px] font-medium text-ink-primary">
                {user.fullName}
              </span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
