import React, { useCallback, useEffect, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { api } from '../../services/api';
import type { NotificationFeed } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { Button } from '../../design-system/components/Button';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import { formatDateShort } from '../../utils/format';

interface NotificationsViewProps {
  searchQuery?: string;
  onDataChanged?: () => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  searchQuery = '',
  onDataChanged,
}) => {
  const { notify } = useToast();
  const [feed, setFeed] = useState<NotificationFeed>({ unreadCount: 0, items: [] });
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getNotifications(100);
      setFeed(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      await load();
      onDataChanged?.();
      notify('All notifications marked as read.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to mark all read.', 'error');
    }
  };

  const handleToggleRead = async (id: number, currentRead: boolean) => {
    try {
      await api.setNotificationRead(id, !currentRead);
      await load();
      onDataChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update notification.', 'error');
    }
  };

  if (loading && !feed.items.length) return <LoadingState label="Loading notifications…" />;
  if (error && !feed.items.length) return <ErrorState message={error} onRetry={load} />;

  const q = searchQuery.trim().toLowerCase();
  const items = feed.items.filter((n) => {
    if (filter === 'unread' && n.isRead) return false;
    if (filter === 'read' && !n.isRead) return false;
    if (q && !`${n.title} ${n.message} ${n.category}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <SurfaceCard
      title="Notifications"
      subtitle={`${feed.unreadCount} unread · ${feed.items.length} total alerts`}
      headerRight={
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-surface-border bg-surface-raised p-0.5 text-xs">
            {(['all', 'unread', 'read'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 rounded-md capitalize transition-colors ${
                  filter === tab
                    ? 'bg-surface-card text-ink-primary font-medium shadow-card'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {feed.unreadCount > 0 && (
            <Button size="sm" variant="secondary" onClick={handleMarkAllRead}>
              <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
              Mark all read
            </Button>
          )}
        </div>
      }
      bodyClassName="p-0"
    >
      {items.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="You are caught up for this filter."
        />
      ) : (
        <ul className="divide-y divide-surface-border">
          {items.map((n) => (
            <li
              key={n.id}
              className={`px-5 py-4 flex items-start justify-between gap-4 transition-colors ${
                !n.isRead ? 'bg-brand-navySoft/30' : 'hover:bg-surface-raised/60'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && (
                    <span
                      className="w-2 h-2 rounded-full bg-brand-navy shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-sm font-medium text-ink-primary">{n.title}</span>
                  <span className="text-xs font-mono text-ink-muted">· {n.category}</span>
                </div>
                <p className="text-sm text-ink-secondary mt-1 leading-relaxed">{n.message}</p>
                <div className="mt-1.5 text-xs font-mono text-ink-muted dv-num">
                  {formatDateShort(n.createdAt)}
                </div>
              </div>

              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleToggleRead(n.id, n.isRead)}
              >
                {n.isRead ? 'Mark unread' : 'Mark read'}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </SurfaceCard>
  );
};
