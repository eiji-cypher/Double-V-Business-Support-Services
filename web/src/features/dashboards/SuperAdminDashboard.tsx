import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Pencil,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { api } from '../../services/api';
import type { SuperAdminDashboardData, UserRole, UserSummary } from '../../types';
import { KpiCard } from '../../design-system/components/KpiCard';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Modal } from '../../design-system/components/Modal';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { formatDateShort } from '../../utils/format';

interface SuperAdminDashboardProps {
  userName: string;
  onNavigateTab: (tabId: string) => void;
  onDataChanged?: () => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  userName,
  onNavigateTab,
  onDataChanged,
}) => {
  const [data, setData] = useState<SuperAdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  // Create User form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('DoubleV@123');
  const [role, setRole] = useState<UserRole>('Staff');
  const [department, setDepartment] = useState('BIR Compliance Team');
  const [companyName, setCompanyName] = useState('');
  const [tinNumber, setTinNumber] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // SuperAdmin Edit User Modal state
  const [editingUser, setEditingUser] = useState<UserSummary | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('Staff');
  const [editPhone, setEditPhone] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editNewPassword, setEditNewPassword] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  // Double-confirmation dialog state
  const [confirmState, setConfirmState] = useState<{
    type: 'archiveUser' | 'toggleUser' | 'saveEditUser';
    user?: UserSummary;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getSuperAdminDashboard(2026);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openEditUser = (u: UserSummary) => {
    setEditingUser(u);
    setEditFullName(u.fullName);
    setEditEmail(u.email);
    setEditRole(u.role);
    setEditPhone(u.phone || '');
    setEditDepartment(u.department || '');
    setEditIsActive(u.isActive);
    setEditNewPassword('');
    setEditError(null);
  };

  const handleConfirmAction = async (reason?: string) => {
    if (!confirmState) return;
    setBusy(true);
    try {
      if (confirmState.type === 'archiveUser' && confirmState.user) {
        await api.archiveItem({
          entityType: 'User',
          entityId: confirmState.user.id,
          reason,
        });
      } else if (confirmState.type === 'toggleUser' && confirmState.user) {
        await api.toggleUserStatus(confirmState.user.id, !confirmState.user.isActive);
      } else if (confirmState.type === 'saveEditUser' && editingUser) {
        await api.updateUser(editingUser.id, {
          fullName: editFullName,
          email: editEmail,
          role: editRole,
          phone: editPhone || null,
          department: editDepartment || null,
          isActive: editIsActive,
          newPassword: editNewPassword.trim() || undefined,
        });
        setEditingUser(null);
      }
      setConfirmState(null);
      await load();
      onDataChanged?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Action failed.';
      if (confirmState.type === 'saveEditUser') setEditError(msg);
      else alert(msg);
      setConfirmState(null);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.createUser({
        fullName,
        email,
        password,
        role,
        department,
        companyName: role === 'Client' ? companyName : undefined,
        tinNumber: role === 'Client' ? tinNumber : undefined,
      });
      setCreateOpen(false);
      setFullName('');
      setEmail('');
      setCompanyName('');
      setTinNumber('');
      await load();
      onDataChanged?.();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create user.');
    }
  };

  if (loading || !data) {
    return <div className="h-64 rounded-xl bg-slate-200/70 animate-pulse" />;
  }

  return (
    <div className="space-y-5">
      {/* SuperAdmin Hero Banner */}
      <div className="dv-glass-hero rounded-xl px-6 py-5 text-white shadow-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            SuperAdmin Platform Governance — {userName}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-blue-100/90">
            Edit any user, client, or staff record, approve profile changes, and safely recover
            archived records.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('archive')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold transition"
          >
            <Archive className="w-4 h-4" />
            Archive &amp; Recovery
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#1c355e] text-xs font-bold shadow hover:bg-blue-50 transition"
          >
            <UserPlus className="w-4 h-4" />
            Provision Account
          </button>
        </div>
      </div>

      {/* 5 SuperAdmin KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <KpiCard
          variant="navy"
          icon={<Users className="w-7 h-7" />}
          value={data.totalUsers}
          label="Total Platform Users"
          sublabel={`${data.activeUsers} Active`}
          onClick={() => onNavigateTab('users')}
        />
        <KpiCard
          variant="lavender"
          icon={<Building2 className="w-7 h-7" />}
          value={data.totalClients}
          label="Client Organizations"
          onClick={() => onNavigateTab('clients')}
        />
        <KpiCard
          variant="green"
          icon={<CheckCircle2 className="w-7 h-7" />}
          value={`${data.averageComplianceRate}%`}
          label="Firm Compliance Avg"
          sublabel={`${data.totalFiledReturns} Filed YTD`}
        />
        <KpiCard
          variant="red"
          icon={<AlertTriangle className="w-7 h-7" />}
          value={data.actionRequiredFilings}
          label="Critical Alerts"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          variant="amber"
          icon={<FileSpreadsheet className="w-7 h-7" />}
          value={data.taxFormCatalog.length}
          label="BIR Form Templates"
          onClick={() => onNavigateTab('forms')}
        />
      </div>

      {/* Role Distribution Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(['SuperAdmin', 'Admin', 'Staff', 'Client'] as UserRole[]).map((r) => (
          <div
            key={r}
            className="bg-white rounded-xl border border-surface-border px-4 py-3 flex items-center justify-between shadow-card"
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {r} Accounts
              </div>
              <div className="text-xl font-extrabold text-slate-800 mt-0.5">
                {data.roleDistribution[r] ?? 0}
              </div>
            </div>
            <StatusBadge label={r} />
          </div>
        ))}
      </div>

      {/* Users Management + Recent Security Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SurfaceCard
          className="lg:col-span-7"
          title="User & Role Governance (All Users, Staff & Clients)"
          subtitle="SuperAdmin can edit any user directly or archive accounts with emergency recovery"
          icon={<ShieldCheck className="w-5 h-5" />}
          bodyClassName="p-0 overflow-x-auto"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-2.5 px-4">User</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {data.users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-800">{u.fullName}</div>
                    <div className="text-[11px] text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge label={u.role} />
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge
                      label={u.isActive ? 'Active' : 'Suspended'}
                      tone={u.isActive ? 'green' : 'red'}
                    />
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => openEditUser(u)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmState({ type: 'toggleUser', user: u })}
                      className={`px-2.5 py-1 rounded-md font-semibold ${
                        u.isActive
                          ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {u.isActive ? 'Suspend' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmState({ type: 'archiveUser', user: u })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold"
                    >
                      <Archive className="w-3 h-3" />
                      Archive
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SurfaceCard>

        <SurfaceCard
          className="lg:col-span-5"
          title="Security & Compliance Audit Logs"
          icon={<Activity className="w-5 h-5" />}
          headerRight={
            <button
              type="button"
              onClick={() => onNavigateTab('audit')}
              className="text-xs font-semibold text-[#2e62a6] hover:underline"
            >
              View All
            </button>
          }
          bodyClassName="p-0"
        >
          <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
            {data.recentAuditLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="px-5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">{log.action}</span>
                  <StatusBadge label={log.userRole || 'System'} />
                </div>
                <p className="text-xs text-slate-600 mt-1">{log.details}</p>
                <div className="text-[11px] text-slate-400 mt-1">
                  {log.userEmail} · {formatDateShort(log.createdAt)}
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>

      {/* Provision User Modal */}
      <Modal
        open={createOpen}
        title="Provision New Account"
        subtitle="Create a new SuperAdmin, Admin, Staff, or Client user in SQL Server."
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateUser} className="space-y-3.5">
          {formError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="SuperAdmin">SuperAdmin</option>
                <option value="Admin">Admin</option>
                <option value="Staff">Staff</option>
                <option value="Client">Client</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Temporary Password
              </label>
              <input
                type="text"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          {role === 'Client' && (
            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g., Horizon Trading Corp."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">TIN</label>
                <input
                  type="text"
                  required
                  value={tinNumber}
                  onChange={(e) => setTinNumber(e.target.value)}
                  placeholder="012-345-678-000"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1c355e] text-white text-xs font-semibold hover:bg-[#14294d]"
            >
              Create Account
            </button>
          </div>
        </form>
      </Modal>

      {/* SuperAdmin Edit Any User Modal */}
      <Modal
        open={Boolean(editingUser)}
        title={`Edit User — ${editingUser?.fullName || ''}`}
        subtitle="SuperAdmin direct edit for SuperAdmin, Admin, Staff, or Client accounts."
        onClose={() => setEditingUser(null)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmState({ type: 'saveEditUser', user: editingUser ?? undefined });
          }}
          className="space-y-3.5"
        >
          {editError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {editError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={editFullName}
                onChange={(e) => setEditFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="SuperAdmin">SuperAdmin</option>
                <option value="Admin">Admin</option>
                <option value="Staff">Staff</option>
                <option value="Client">Client</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <input
                type="text"
                value={editDepartment}
                onChange={(e) => setEditDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reset Password (optional)
              </label>
              <input
                type="text"
                value={editNewPassword}
                onChange={(e) => setEditNewPassword(e.target.value)}
                placeholder="Leave blank to keep current"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-1">
            <input
              type="checkbox"
              checked={editIsActive}
              onChange={(e) => setEditIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#1c355e]"
            />
            Account Active
          </label>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1c355e] text-white text-xs font-semibold hover:bg-[#14294d]"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Double-Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        tone={
          confirmState?.type === 'archiveUser'
            ? 'danger'
            : confirmState?.type === 'toggleUser'
              ? 'warning'
              : 'primary'
        }
        title={
          confirmState?.type === 'archiveUser'
            ? `Are you sure you want to archive ${confirmState.user?.fullName}?`
            : confirmState?.type === 'toggleUser'
              ? `Are you sure you want to ${confirmState.user?.isActive ? 'suspend' : 'reactivate'} ${confirmState.user?.fullName}?`
              : `Save changes for ${editingUser?.fullName}?`
        }
        message={
          confirmState?.type === 'archiveUser'
            ? 'This account will be removed from active directories and signed out of access.'
            : confirmState?.type === 'toggleUser'
              ? confirmState.user?.isActive
                ? 'Suspending this account temporarily blocks login until an admin reactivates it.'
                : 'Reactivating restores normal sign-in access for this account.'
              : 'Please double-check the updated role, email, and details before saving.'
        }
        safetyNote={
          confirmState?.type === 'archiveUser'
            ? 'This user will NOT be permanently deleted. You can revert this action anytime in the Archive & Recovery Center.'
            : undefined
        }
        confirmLabel={
          confirmState?.type === 'archiveUser'
            ? 'Yes, Archive Account'
            : confirmState?.type === 'toggleUser'
              ? confirmState.user?.isActive
                ? 'Yes, Suspend Account'
                : 'Yes, Activate Account'
              : 'Yes, Save User Details'
        }
        requireDoubleCheck={confirmState?.type === 'archiveUser'}
        showReasonInput={confirmState?.type === 'archiveUser'}
        busy={busy}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};
