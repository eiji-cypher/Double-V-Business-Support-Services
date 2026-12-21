import React, { useEffect, useRef, useState } from 'react';
import {
  ArchiveRestore,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CheckCheck,
  CheckSquare,
  ClipboardCheck,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Grid2x2,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Mail,
  MailOpen,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../design-system/components/BrandLogo';
import { ROLE_PORTAL_CONFIG, type NavItem } from '../config/navigation';
import { api } from '../services/api';
import type { AuthUser, NotificationItem } from '../types';
import { formatDateShort } from '../utils/format';

export interface PortalShellProps {
  user: AuthUser;
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  onLogout: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  notificationRefreshTick?: number;
  children: React.ReactNode;
}

const iconMap: Record<NavItem['icon'], React.ReactNode> = {
  dashboard: <LayoutDashboard className="w-[18px] h-[18px]" />,
  compliance: <ShieldCheck className="w-[18px] h-[18px]" />,
  submissions: <FileCheck2 className="w-[18px] h-[18px]" />,
  documents: <FolderOpen className="w-[18px] h-[18px]" />,
  tasks: <CheckSquare className="w-[18px] h-[18px]" />,
  calendar: <CalendarDays className="w-[18px] h-[18px]" />,
  reports: <BarChart3 className="w-[18px] h-[18px]" />,
  profile: <UserCircle className="w-[18px] h-[18px]" />,
  support: <HelpCircle className="w-[18px] h-[18px]" />,
  clients: <Building2 className="w-[18px] h-[18px]" />,
  users: <Users className="w-[18px] h-[18px]" />,
  forms: <FileSpreadsheet className="w-[18px] h-[18px]" />,
  audit: <FileText className="w-[18px] h-[18px]" />,
  approvals: <ClipboardCheck className="w-[18px] h-[18px]" />,
  profileApprovals: <UserCheck className="w-[18px] h-[18px]" />,
  archive: <ArchiveRestore className="w-[18px] h-[18px]" />,
  settings: <Settings className="w-[18px] h-[18px]" />,
};

export const PortalShell: React.FC<PortalShellProps> = ({
  user,
  activeTab,
  onSelectTab,
  onLogout,
  searchQuery,
  onSearchChange,
  notificationRefreshTick = 0,
  children,
}) => {
  const config = ROLE_PORTAL_CONFIG[user.role];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Notifications dropdown state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement>(null);

  const loadNotifications = async () => {
    setLoadingNotifs(true);
    try {
      const feed = await api.getNotifications(12);
      setNotifications(feed.items);
      setUnreadCount(feed.unreadCount);
    } catch {
      // Keep UI usable even if notification poll transiently fails
    } finally {
      setLoadingNotifs(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user.id, activeTab, notificationRefreshTick]);

  // Close notification dropdown on outside click or Escape
  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen]);

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead();
    await loadNotifications();
  };

  const handleToggleNotifRead = async (item: NotificationItem, nextIsRead: boolean) => {
    await api.setNotificationRead(item.id, nextIsRead);
    await loadNotifications();
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas">
      {/* Top Utility Bar (Dark Navy bar modeled after sample UI) */}
      <header className="h-12 bg-[#162d55] text-white px-4 flex items-center justify-between gap-4 sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-1.5 rounded-md hover:bg-white/10"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <Grid2x2 className="w-4 h-4 text-blue-200 hidden sm:block" />
          <span className="font-semibold text-sm tracking-tight truncate">
            Double V Business Support Services
          </span>
          <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded bg-white/15 text-[11px] font-semibold text-blue-100">
            {user.role}
          </span>
        </div>

        {/* Center Search Box */}
        <div className="hidden sm:flex flex-1 max-w-md items-center bg-white rounded-md px-3 py-1.5 text-slate-700 shadow-inner">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search returns, BIR forms, clients, tasks..."
            className="w-full bg-transparent text-xs focus:outline-none placeholder:text-slate-400"
          />
        </div>

        {/* Right Utility Icons + User Badge */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Notification Bell + Dropdown */}
          <div className="relative" ref={notifContainerRef}>
            <button
              type="button"
              onClick={() => {
                const next = !notifOpen;
                setNotifOpen(next);
                if (next) loadNotifications();
              }}
              title="Notifications"
              aria-label="Notifications"
              className={`p-1.5 rounded-md transition relative ${
                notifOpen ? 'bg-white/20 text-white' : 'hover:bg-white/10 text-blue-100 hover:text-white'
              }`}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-[360px] sm:w-[410px] max-w-[92vw] bg-white text-slate-800 rounded-xl border border-slate-200 shadow-2xl overflow-hidden z-50">
                {/* Dropdown Header */}
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                        {unreadCount} unread
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    disabled={unreadCount === 0}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2e62a6] hover:text-[#1c355e] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all as read
                  </button>
                </div>

                {/* Notification List */}
                <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
                  {loadingNotifs && notifications.length === 0 && (
                    <div className="p-6 text-center text-xs text-slate-400">
                      Loading notifications...
                    </div>
                  )}

                  {!loadingNotifs && notifications.length === 0 && (
                    <div className="p-6 text-center text-xs text-slate-400">
                      You have no notifications yet.
                    </div>
                  )}

                  {notifications.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 flex items-start justify-between gap-3 transition ${
                        n.isRead ? 'bg-white hover:bg-slate-50/70' : 'bg-blue-50/50 hover:bg-blue-50/80'
                      }`}
                    >
                      <div
                        className="flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer"
                        onClick={() => {
                          if (!n.isRead) handleToggleNotifRead(n, true);
                        }}
                      >
                        <span
                          className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                            n.isRead ? 'bg-slate-300' : 'bg-[#4f46e5]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-xs leading-snug ${
                              n.isRead ? 'font-medium text-slate-700' : 'font-bold text-slate-900'
                            }`}
                          >
                            {n.title}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                            {n.message}
                          </p>
                          <div className="text-[10px] text-slate-400 mt-1">
                            {n.category} · {formatDateShort(n.createdAt)}
                          </div>
                        </div>
                      </div>

                      {/* Right-side Mark as Unread / Mark as Read toggle button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleNotifRead(n, !n.isRead);
                        }}
                        title={n.isRead ? 'Mark as unread' : 'Mark as read'}
                        className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold transition ${
                          n.isRead
                            ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {n.isRead ? (
                          <>
                            <Mail className="w-3 h-3" />
                            <span>Mark unread</span>
                          </>
                        ) : (
                          <>
                            <MailOpen className="w-3 h-3" />
                            <span>Mark read</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>

                {/* Footer: Show All Notifications */}
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onSelectTab('notifications');
                    }}
                    className="w-full py-1.5 rounded-lg bg-[#1c355e] hover:bg-[#14294d] text-white text-xs font-semibold transition"
                  >
                    Show all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Settings Gear Button -> Redirects directly to Account Settings / Edit Profile */}
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            title="Account Settings & Profile Details"
            aria-label="Account Settings"
            className={`p-1.5 rounded-md transition ${
              activeTab === 'settings'
                ? 'bg-white/20 text-white'
                : 'hover:bg-white/10 text-blue-100 hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 pl-2 border-l border-white/15">
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              className="hidden md:block text-right leading-tight hover:opacity-90 transition"
              title="Open Account Settings"
            >
              <div className="text-xs font-semibold text-white">{user.fullName}</div>
              <div className="text-[10px] text-blue-200">{user.email}</div>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              title="Account Settings"
              className="w-8 h-8 rounded-full bg-[#4f46e5] border border-white/25 flex items-center justify-center text-xs font-bold text-white shadow hover:brightness-110 transition"
            >
              {user.avatarInitials}
            </button>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="p-1.5 rounded-md hover:bg-rose-500/20 text-blue-100 hover:text-rose-200 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Portal Brand & Horizontal Tab Sub-header (Matches sample UI glass building header) */}
      <div className="dv-subheader-glass border-b border-surface-border">
        <div className="px-4 sm:px-6 pt-3.5 flex flex-col lg:flex-row lg:items-end gap-3 lg:gap-8">
          <div className="pb-2 lg:pb-3.5 lg:w-52 shrink-0">
            <BrandLogo subtitle={config.brandSubtitle} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="leading-snug">
              <h1 className="text-lg sm:text-[21px] font-bold text-[#14294d] tracking-tight">
                {config.portalTitle}
              </h1>
              <p className="text-xs text-slate-500 font-medium">{config.workspaceSubtitle}</p>
            </div>

            {/* Top Horizontal Nav Tabs */}
            <nav className="mt-2.5 flex items-center gap-1 sm:gap-5 overflow-x-auto no-scrollbar">
              {config.topTabs.map((tab) => {
                const isActive =
                  activeTab === tab.id || (tab.id === 'dashboard' && activeTab === 'compliance');
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    className={`pb-2.5 px-1.5 text-[13px] font-semibold whitespace-nowrap border-b-[3px] transition-colors ${
                      isActive
                        ? 'border-[#4f46e5] text-[#14294d]'
                        : 'border-transparent text-slate-600 hover:text-[#14294d]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* Main Body: Left Sidebar + Flexible Content Canvas */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-56 shrink-0 bg-surface-sidebar border-r border-surface-border flex-col py-4 px-2.5">
          <nav className="space-y-1 flex-1">
            {config.sidebarItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-all relative ${
                    isActive
                      ? 'bg-[#e9e6fb] text-[#35267a] font-semibold shadow-[inset_3px_0_0_#5b46d9]'
                      : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                  }`}
                >
                  <span className={isActive ? 'text-[#5b46d9]' : 'text-slate-500'}>
                    {iconMap[item.icon]}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-4 pt-3 border-t border-slate-200/80 px-2">
            <div className="rounded-lg bg-white border border-slate-200/80 p-3 text-[11px] text-slate-500">
              <div className="font-semibold text-slate-700">Double V Portal v1.0</div>
              <div className="mt-0.5">Role: {user.role}</div>
              <button
                type="button"
                onClick={onLogout}
                className="mt-2 inline-flex items-center gap-1.5 text-rose-600 hover:text-rose-700 font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-64 max-w-[80vw] bg-white h-full shadow-xl p-4 flex flex-col z-10">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <BrandLogo compact />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-md text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="mt-3 space-y-1 flex-1 overflow-y-auto">
                {config.sidebarItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                        isActive
                          ? 'bg-[#e9e6fb] text-[#35267a] font-semibold'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {iconMap[item.icon]}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Active Page Slot */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 overflow-x-hidden">
          <div className="max-w-[1440px] mx-auto space-y-5">{children}</div>
        </main>
      </div>
    </div>
  );
};
