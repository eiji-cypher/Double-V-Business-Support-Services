import React, { useCallback, useEffect, useState } from 'react';
import { Archive, Eye, EyeOff, Pencil, UserPlus } from 'lucide-react';
import { api } from '../../services/api';
import type { SuperAdminDashboardData, UserRole, UserSummary } from '../../types';
import { KpiCard } from '../../design-system/components/KpiCard';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Modal } from '../../design-system/components/Modal';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { EditUserModal } from '../../design-system/components/EditUserModal';
import { Button } from '../../design-system/components/Button';
import { FormField, inputBaseClass } from '../../design-system/components/FormField';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import { formatComplianceRate, formatDateShort, getCurrentFiscalYear } from '../../utils/format';

interface SuperAdminDashboardProps {
  userName: string;
  searchQuery: string;
  onNavigateTab: (tab: string) => void;
  onDataChanged?: () => void;
}

type ConfirmActionState =
  | { kind: 'toggleUser'; user: UserSummary }
  | { kind: 'archiveUser'; user: UserSummary }
  | null;

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  userName,
  searchQuery,
  onNavigateTab,
  onDataChanged,
}) => {
  const { notify } = useToast();
  const [data, setData] = useState<SuperAdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showCreatePwd, setShowCreatePwd] = useState(false);
  const [role, setRole] = useState<UserRole>('Staff');
  const [department, setDepartment] = useState('BIR Compliance Team');
  const [companyName, setCompanyName] = useState('');
  const [tinNumber, setTinNumber] = useState('');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingUser, setEditingUser] = useState<UserSummary | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getSuperAdminDashboard(getCurrentFiscalYear());
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load governance overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (password.length < 6) {
      setCreateError('Temporary password must be at least 6 characters.');
      return;
    }
    setCreating(true);
    try {
      await api.createUser({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
        department: department.trim() || undefined,
        companyName: role === 'Client' ? companyName.trim() : undefined,
        tinNumber: role === 'Client' ? tinNumber.trim() : undefined,
      });
      setCreateOpen(false);
      setFullName('');
      setEmail('');
      setPassword('');
      setCompanyName('');
      setTinNumber('');
      await load();
      onDataChanged?.();
      notify(`Created ${role} account for ${email.trim()}.`, 'success');
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create user.');
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmAction = async (reason?: string) => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.kind === 'toggleUser') {
        const nextActive = !confirmAction.user.isActive;
        await api.toggleUserStatus(confirmAction.user.id, nextActive);
        notify(
          `${confirmAction.user.fullName} ${nextActive ? 'activated' : 'suspended'}.`,
          'success',
        );
      } else {
        await api.archiveItem({
          entityType: 'User',
          entityId: confirmAction.user.id,
          reason: reason || 'Archived by SuperAdmin',
        });
        notify(`Archived ${confirmAction.user.fullName}.`, 'success');
      }
      setConfirmAction(null);
      await load();
      onDataChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  if (loading && !data) return <LoadingState label="Loading governance suite…" />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const q = searchQuery.trim().toLowerCase();
  const users = q
    ? data.users.filter((u) =>
        `${u.fullName} ${u.email} ${u.role} ${u.department ?? ''}`.toLowerCase().includes(q),
      )
    : data.users;
  const auditLogs = q
    ? data.recentAuditLogs.filter((l) =>
        `${l.action} ${l.userEmail ?? ''} ${l.details ?? ''} ${l.entityName}`.toLowerCase().includes(q),
      )
    : data.recentAuditLogs;

  return (
    <div className="space-y-6">
      {/* Contextual Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-medium tracking-tight text-ink-primary">
            Executive governance
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Signed in as {userName} · manage accounts, roles, BIR form templates, and audit history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => onNavigateTab('archive')}>
            Archive & recovery
          </Button>
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <UserPlus className="w-4 h-4" strokeWidth={1.5} />
            New user account
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <KpiCard
          tone="accent"
          value={data.totalUsers}
          label="Total accounts"
          sublabel={`${data.activeUsers} active`}
          onClick={() => onNavigateTab('users')}
        />
        <KpiCard
          tone="positive"
          value={formatComplianceRate(data.averageComplianceRate)}
          label="Firm compliance"
          sublabel={`${data.totalClients} client organizations`}
          onClick={() => onNavigateTab('clients')}
        />
        <KpiCard
          tone="warning"
          value={data.totalFiledReturns}
          label="Filed returns"
          sublabel="Firm YTD"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          tone={data.actionRequiredFilings > 0 ? 'danger' : 'neutral'}
          value={data.actionRequiredFilings}
          label="Flagged filings"
          sublabel="Overdue or action needed"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          tone="neutral"
          value={data.taxFormCatalog.length}
          label="BIR form catalog"
          sublabel="Active templates"
          onClick={() => onNavigateTab('forms')}
        />
      </div>

      {/* Role Distribution Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {(['SuperAdmin', 'Admin', 'Staff', 'Client'] as const).map((r) => (
          <div
            key={r}
            className="rounded-xl border border-surface-border bg-surface-card px-4 py-3 flex items-center justify-between"
          >
            <span className="text-sm text-ink-secondary">{r}</span>
            <span className="text-lg font-mono font-medium text-ink-primary dv-num">
              {data.roleDistribution[r] ?? 0}
            </span>
          </div>
        ))}
      </div>

      {/* Users Table + Audit Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SurfaceCard
          className="xl:col-span-8"
          title="User accounts & access control"
          subtitle="Provision accounts, adjust role assignments, or archive inactive users."
          bodyClassName="p-0"
        >
          {users.length === 0 ? (
            <EmptyState title="No matching user accounts" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                    <th className="py-3 pl-5 pr-3 font-medium">User</th>
                    <th className="py-3 px-3 font-medium">Role</th>
                    <th className="py-3 px-3 font-medium">Status</th>
                    <th className="py-3 px-3 font-medium hidden 2xl:table-cell">Last login</th>
                    <th className="py-3 pl-3 pr-5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-surface-raised/60 transition-colors">
                      <td className="py-3 pl-5 pr-3">
                        <div className="font-medium text-ink-primary">{u.fullName}</div>
                        <div className="text-xs font-mono text-ink-muted">{u.email}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-xs font-medium text-ink-secondary">{u.role}</span>
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge
                          label={u.isActive ? 'Active' : 'Suspended'}
                          tone={u.isActive ? 'green' : 'red'}
                        />
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-ink-muted dv-num whitespace-nowrap hidden 2xl:table-cell">
                        {formatDateShort(u.lastLoginAt)}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap space-x-1">
                        <Button size="sm" variant="secondary" onClick={() => setEditingUser(u)}>
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmAction({ kind: 'toggleUser', user: u })}
                        >
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </Button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ kind: 'archiveUser', user: u })}
                          aria-label={`Archive ${u.fullName}`}
                          title="Archive user"
                          className="p-1.5 rounded-lg text-ink-muted hover:text-status-danger hover:bg-status-dangerBg transition-colors align-middle"
                        >
                          <Archive className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard
          className="xl:col-span-4"
          title="Recent security audit log"
          headerRight={
            <button
              type="button"
              onClick={() => onNavigateTab('audit')}
              className="text-xs font-medium text-brand-navy hover:underline"
            >
              View all
            </button>
          }
          bodyClassName="p-0"
        >
          {auditLogs.length === 0 ? (
            <EmptyState title="No recent audit events" />
          ) : (
            <ul className="divide-y divide-surface-border max-h-[460px] overflow-y-auto">
              {auditLogs.slice(0, 12).map((log) => (
                <li key={log.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-ink-primary">{log.action}</span>
                    <span className="text-[11px] font-mono text-ink-muted dv-num">
                      {formatDateShort(log.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary mt-0.5 line-clamp-2">{log.details}</p>
                  <div className="text-[11px] font-mono text-ink-muted mt-1">
                    {log.userEmail || 'System'} · {log.userRole || 'System'}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      </div>

      {/* Create User Modal */}
      <Modal
        open={createOpen}
        title="Provision user account"
        subtitle="Create a SuperAdmin, Admin, Staff, or Client portal account."
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          {createError && (
            <div
              role="alert"
              className="rounded-lg border border-status-danger/25 bg-status-dangerBg px-3 py-2 text-xs text-status-danger"
            >
              {createError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label="Full name" required>
              {(id) => (
                <input
                  id={id}
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>

            <FormField label="Email address" required>
              {(id) => (
                <input
                  id={id}
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label="Temporary password" required hint="Minimum 6 characters.">
              {(id) => (
                <div className="relative">
                  <input
                    id={id}
                    type={showCreatePwd ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter temporary password"
                    className={`${inputBaseClass} pr-9`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePwd((v) => !v)}
                    aria-label={showCreatePwd ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary"
                  >
                    {showCreatePwd ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              )}
            </FormField>

            <FormField label="Workspace role" required>
              {(id) => (
                <select
                  id={id}
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className={inputBaseClass}
                >
                  <option value="Client">Client</option>
                  <option value="Staff">Staff</option>
                  <option value="Admin">Admin</option>
                  <option value="SuperAdmin">SuperAdmin</option>
                </select>
              )}
            </FormField>
          </div>

          <FormField label="Department">
            {(id) => (
              <input
                id={id}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={inputBaseClass}
              />
            )}
          </FormField>

          {role === 'Client' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-surface-border">
              <FormField label="Company name" required>
                {(id) => (
                  <input
                    id={id}
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g., Manila Tech Corp."
                    className={inputBaseClass}
                  />
                )}
              </FormField>
              <FormField label="TIN number" required>
                {(id) => (
                  <input
                    id={id}
                    required
                    value={tinNumber}
                    onChange={(e) => setTinNumber(e.target.value)}
                    placeholder="012-345-678-000"
                    className={`${inputBaseClass} font-mono`}
                  />
                )}
              </FormField>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={creating}>
              {creating ? 'Creating…' : 'Create account'}
            </Button>
          </div>
        </form>
      </Modal>

      <EditUserModal
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onSaved={async () => {
          await load();
          onDataChanged?.();
        }}
      />

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.kind === 'archiveUser'
            ? 'Archive user account'
            : confirmAction?.user.isActive
              ? 'Suspend user account'
              : 'Activate user account'
        }
        description={
          confirmAction?.kind === 'archiveUser'
            ? `Move ${confirmAction.user.fullName} (${confirmAction.user.email}) to Archive & Recovery? Their access will be suspended immediately and can be restored anytime.`
            : confirmAction?.user.isActive
              ? `Suspend ${confirmAction.user.fullName} (${confirmAction.user.email})? They will be signed out and unable to access the portal.`
              : `Restore portal access for ${confirmAction?.user.fullName ?? ''}?`
        }
        confirmLabel={
          confirmAction?.kind === 'archiveUser'
            ? 'Archive user'
            : confirmAction?.user.isActive
              ? 'Suspend account'
              : 'Activate account'
        }
        variant={
          confirmAction?.kind === 'archiveUser' || confirmAction?.user.isActive
            ? 'danger'
            : 'primary'
        }
        requireReason={confirmAction?.kind === 'archiveUser'}
        busy={confirmBusy}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
};
