import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Mail, MailOpen } from 'lucide-react';
import { api } from '../../services/api';
import type { NotificationItem } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { formatDateShort } from '../../utils/format';

interface NotificationsViewProps {
  onDataChanged?: () => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({ onDataChanged }) => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const feed = await api.getNotifications(200);
      setItems(feed.items);
      setUnreadCount(feed.unreadCount);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead();
    await load();
    onDataChanged?.();
  };

  const handleToggleRead = async (item: NotificationItem, nextIsRead: boolean) => {
    await api.setNotificationRead(item.id, nextIsRead);
    await load();
    onDataChanged?.();
  };

  const visible = items.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    if (filter === 'read') return n.isRead;
    return true;
  });

  if (loading) {
    return <div className="h-64 rounded-xl bg-slate-200/70 animate-pulse" />;
  }

  return (
    <SurfaceCard
      title="All Notifications"
      subtitle={`${items.length} total · ${unreadCount} unread`}
      icon={<Bell className="w-5 h-5" />}
      headerRight={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
            {(['all', 'unread', 'read'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 rounded-md font-semibold capitalize transition ${
                  filter === tab
                    ? 'bg-white text-[#1c355e] shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c355e] hover:bg-[#14294d] disabled:opacity-40 text-white text-xs font-semibold transition"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all as read
          </button>
        </div>
      }
      bodyClassName="p-0"
    >
      {visible.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-400">
          No notifications match this filter.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {visible.map((n) => (
            <div
              key={n.id}
              className={`px-5 py-4 flex items-start justify-between gap-4 transition ${
                n.isRead ? 'bg-white hover:bg-slate-50/70' : 'bg-blue-50/45 hover:bg-blue-50/70'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <span
                  className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                    n.isRead ? 'bg-slate-300' : 'bg-[#4f46e5]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm ${
                        n.isRead ? 'font-medium text-slate-700' : 'font-bold text-slate-900'
                      }`}
                    >
                      {n.title}
                    </span>
                    <StatusBadge label={n.category} tone={n.isRead ? 'slate' : 'blue'} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {formatDateShort(n.createdAt)} · {n.isRead ? 'Read' : 'Unread'}
                  </div>
                </div>
              </div>

              {/* Right-side Mark as Unread / Mark as Read button */}
              <button
                type="button"
                onClick={() => handleToggleRead(n, !n.isRead)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                  n.isRead
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {n.isRead ? (
                  <>
                    <Mail className="w-3.5 h-3.5" />
                    Mark as unread
                  </>
                ) : (
                  <>
                    <MailOpen className="w-3.5 h-3.5" />
                    Mark as read
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </SurfaceCard>
  );
};
