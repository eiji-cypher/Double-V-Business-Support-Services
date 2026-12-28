import React, { useCallback, useEffect, useState } from 'react';
import { Archive, Pencil } from 'lucide-react';
import { api } from '../../services/api';
import type { AuthUser, UserSummary } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Button } from '../../design-system/components/Button';
import { EditUserModal } from '../../design-system/components/EditUserModal';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import { formatDateShort } from '../../utils/format';

interface UsersDirectoryViewProps {
  user: AuthUser;
  searchQuery: string;
  onDataChanged?: () => void;
}

export const UsersDirectoryView: React.FC<UsersDirectoryViewProps> = ({
  user,
  searchQuery,
  onDataChanged,
}) => {
  const { notify } = useToast();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<UserSummary | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<UserSummary | null>(null);
  const [archiving, setArchiving] = useState(false);

  const isSuperAdmin = user.role === 'SuperAdmin';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Admin's "Staff & team" view scopes cleanly to Staff officers; SuperAdmin sees all roles
      const data = await api.getUsers(user.role === 'Admin' ? 'Staff' : undefined);
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load directory.');
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmArchive = async (reason?: string) => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await api.archiveItem({
        entityType: 'User',
        entityId: archiveTarget.id,
        reason: reason || 'Archived from user directory',
      });
      setArchiveTarget(null);
      await load();
      onDataChanged?.();
      notify(`Archived ${archiveTarget.fullName}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to archive user.', 'error');
    } finally {
      setArchiving(false);
    }
  };

  if (loading && !users.length) return <LoadingState label="Loading user directory…" />;
  if (error && !users.length) return <ErrorState message={error} onRetry={load} />;

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? users.filter((u) =>
        `${u.fullName} ${u.email} ${u.role} ${u.department ?? ''}`.toLowerCase().includes(q),
      )
    : users;

  return (
    <>
      <SurfaceCard
        title={isSuperAdmin ? 'User management' : 'Compliance officers & team'}
        subtitle={
          isSuperAdmin
            ? 'All active portal accounts across SuperAdmin, Admin, Staff, and Client workspaces.'
            : 'Active Double V compliance officers available for client assignment.'
        }
        bodyClassName="p-0"
      >
        {filtered.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                  <th className="py-3 px-5 font-medium">Name</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                  <th className="py-3 px-4 font-medium">Department</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Last login</th>
                  {isSuperAdmin && <th className="py-3 px-5 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-sm">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-raised/60 transition-colors">
                    <td className="py-3 px-5">
                      <div className="font-medium text-ink-primary">{u.fullName}</div>
                      <div className="text-xs font-mono text-ink-muted">{u.email}</div>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-ink-secondary">{u.role}</td>
                    <td className="py-3 px-4 text-ink-secondary">{u.department || '—'}</td>
                    <td className="py-3 px-4">
                      <StatusBadge
                        label={u.isActive ? 'Active' : 'Suspended'}
                        tone={u.isActive ? 'green' : 'red'}
                      />
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-ink-muted dv-num whitespace-nowrap">
                      {formatDateShort(u.lastLoginAt)}
                    </td>
                    {isSuperAdmin && (
                      <td className="py-3 px-5 text-right whitespace-nowrap space-x-1">
                        <Button size="sm" variant="secondary" onClick={() => setEditing(u)}>
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setArchiveTarget(u)}
                        >
                          <Archive className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Archive
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      <EditUserModal
        user={editing}
        onClose={() => setEditing(null)}
        onSaved={async () => {
          await load();
          onDataChanged?.();
        }}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive user account"
        description={
          archiveTarget
            ? `Move ${archiveTarget.fullName} (${archiveTarget.email}) to Archive & Recovery?`
            : ''
        }
        confirmLabel="Archive user"
        variant="danger"
        requireReason
        busy={archiving}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
      />
    </>
  );
};

