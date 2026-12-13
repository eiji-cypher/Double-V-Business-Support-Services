import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { api } from '../../services/api';
import type { SuperAdminDashboardData, UserRole } from '../../types';
import { KpiCard } from '../../design-system/components/KpiCard';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Modal } from '../../design-system/components/Modal';
import { formatDateShort } from '../../utils/format';

interface SuperAdminDashboardProps {
  userName: string;
  onNavigateTab: (tabId: string) => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  userName,
  onNavigateTab,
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

  const handleToggleUser = async (userId: number, currentActive: boolean) => {
    try {
      await api.toggleUserStatus(userId, !currentActive);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Unable to update user.');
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
            Manage all 4 role tiers (SuperAdmin, Admin, Staff, Client), BIR tax form templates, and
            live security audit trails.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#1c355e] text-xs font-bold shadow hover:bg-blue-50 transition"
        >
          <UserPlus className="w-4 h-4" />
          Provision Account
        </button>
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
          title="User & Role Governance"
          subtitle="Activate, deactivate, or provision SuperAdmin, Admin, Staff, and Client users"
          icon={<ShieldCheck className="w-5 h-5" />}
          bodyClassName="p-0 overflow-x-auto"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-2.5 px-4">User</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Access</th>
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
                  <td className="py-3 px-3 text-slate-600">{u.department || '—'}</td>
                  <td className="py-3 px-3">
                    <StatusBadge
                      label={u.isActive ? 'Active' : 'Suspended'}
                      tone={u.isActive ? 'green' : 'red'}
                    />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleUser(u.id, u.isActive)}
                      className={`px-2.5 py-1 rounded-md font-semibold ${
                        u.isActive
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {u.isActive ? 'Suspend' : 'Activate'}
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
    </div>
  );
};
