import React, { useEffect, useState } from 'react';
import {
  Activity,
  Archive,
  BarChart3,
  Building2,
  CalendarDays,
  CheckSquare,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  Headphones,
  Mail,
  Pencil,
  Phone,
  Upload,
  UserCircle,
  Users,
} from 'lucide-react';
import { api } from '../../services/api';
import type {
  ArchiveEntityType,
  AuditLog,
  AuthUser,
  ClientDocument,
  ClientSummary,
  ComplianceTask,
  TaxFiling,
  TaxFormType,
  UserRole,
  UserSummary,
} from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Modal } from '../../design-system/components/Modal';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import {
  formatDateShort,
  formatFileSize,
  formatMonthDayBadge,
  formatPeso,
} from '../../utils/format';

interface SharedViewProps {
  tabId: string;
  user: AuthUser;
  searchQuery: string;
  onDataChanged?: () => void;
}

export const SharedWorkspaceViews: React.FC<SharedViewProps> = ({
  tabId,
  user,
  searchQuery,
  onDataChanged,
}) => {
  const [filings, setFilings] = useState<TaxFiling[]>([]);
  const [tasks, setTasks] = useState<ComplianceTask[]>([]);
  const [docs, setDocs] = useState<ClientDocument[]>([]);
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [staffList, setStaffList] = useState<UserSummary[]>([]);
  const [forms, setForms] = useState<TaxFormType[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [newDocName, setNewDocName] = useState('');
  const [newDocCategory, setNewDocCategory] = useState('Sales & Purchases');

  // SuperAdmin Edit Client modal state
  const [editingClient, setEditingClient] = useState<ClientSummary | null>(null);
  const [cCompanyName, setCCompanyName] = useState('');
  const [cTin, setCTin] = useState('');
  const [cRdo, setCRdo] = useState('');
  const [cIndustry, setCIndustry] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cContactPerson, setCContactPerson] = useState('');
  const [cContactEmail, setCContactEmail] = useState('');
  const [cContactPhone, setCContactPhone] = useState('');
  const [cTaxClass, setCTaxClass] = useState('VAT Registered');
  const [cStaffId, setCStaffId] = useState<string>('');
  const [cComplianceRate, setCComplianceRate] = useState('100');
  const [cStatus, setCStatus] = useState('Active');

  // SuperAdmin Edit User modal state
  const [editingUser, setEditingUser] = useState<UserSummary | null>(null);
  const [uFullName, setUFullName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRole, setURole] = useState<UserRole>('Staff');
  const [uPhone, setUPhone] = useState('');
  const [uDepartment, setUDepartment] = useState('');
  const [uIsActive, setUIsActive] = useState(true);
  const [uNewPassword, setUNewPassword] = useState('');

  // Double-confirm dialog for Archive or Save Edit
  const [confirmState, setConfirmState] = useState<
    | { kind: 'archive'; entityType: ArchiveEntityType; entityId: number; label: string }
    | { kind: 'saveClient' }
    | { kind: 'saveUser' }
    | null
  >(null);
  const [busy, setBusy] = useState(false);

  const q = searchQuery.trim().toLowerCase();
  const isSuperAdmin = user.role === 'SuperAdmin';
  const canArchiveCompliance = user.role !== 'Client';

  const loadData = async () => {
    setLoading(true);
    try {
      if (['submissions', 'calendar', 'reports', 'compliance'].includes(tabId)) {
        setFilings(await api.getFilings());
      } else if (tabId === 'tasks') {
        setTasks(await api.getTasks());
      } else if (tabId === 'documents') {
        setDocs(await api.getDocuments());
      } else if (['clients', 'profile'].includes(tabId)) {
        const list = await api.getClients();
        setClients(list);
        if (isSuperAdmin) {
          setStaffList(await api.getUsers('Staff'));
        }
      } else if (tabId === 'users') {
        setUsers(await api.getUsers());
      } else if (tabId === 'forms') {
        setForms(await api.getTaxForms());
      } else if (tabId === 'audit') {
        setLogs(await api.getAuditLogs(100));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tabId]);

  const openEditClient = (c: ClientSummary) => {
    setEditingClient(c);
    setCCompanyName(c.companyName);
    setCTin(c.tinNumber);
    setCRdo(c.rdoCode);
    setCIndustry(c.industry || '');
    setCAddress(c.businessAddress || '');
    setCContactPerson(c.contactPerson || '');
    setCContactEmail(c.contactEmail || '');
    setCContactPhone(c.contactPhone || '');
    setCTaxClass(c.taxClassification);
    setCStaffId(c.assignedStaffId ? String(c.assignedStaffId) : '');
    setCComplianceRate(String(c.complianceRate));
    setCStatus(c.status);
  };

  const openEditUser = (u: UserSummary) => {
    setEditingUser(u);
    setUFullName(u.fullName);
    setUEmail(u.email);
    setURole(u.role);
    setUPhone(u.phone || '');
    setUDepartment(u.department || '');
    setUIsActive(u.isActive);
    setUNewPassword('');
  };

  const handleConfirm = async (reason?: string) => {
    if (!confirmState) return;
    setBusy(true);
    try {
      if (confirmState.kind === 'archive') {
        await api.archiveItem({
          entityType: confirmState.entityType,
          entityId: confirmState.entityId,
          reason,
        });
      } else if (confirmState.kind === 'saveClient' && editingClient) {
        await api.updateClient(editingClient.id, {
          companyName: cCompanyName,
          tinNumber: cTin,
          rdoCode: cRdo,
          industry: cIndustry || null,
          businessAddress: cAddress || null,
          contactPerson: cContactPerson || null,
          contactEmail: cContactEmail || null,
          contactPhone: cContactPhone || null,
          taxClassification: cTaxClass,
          assignedStaffId: cStaffId ? Number(cStaffId) : null,
          assignedAdminId: editingClient.assignedAdminId ?? null,
          complianceRate: Number(cComplianceRate) || 0,
          status: cStatus,
        });
        setEditingClient(null);
      } else if (confirmState.kind === 'saveUser' && editingUser) {
        await api.updateUser(editingUser.id, {
          fullName: uFullName,
          email: uEmail,
          role: uRole,
          phone: uPhone || null,
          department: uDepartment || null,
          isActive: uIsActive,
          newPassword: uNewPassword.trim() || undefined,
        });
        setEditingUser(null);
      }
      setConfirmState(null);
      await loadData();
      onDataChanged?.();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Unable to complete action.');
      setConfirmState(null);
    } finally {
      setBusy(false);
    }
  };

  if (loading && tabId !== 'support') {
    return <div className="h-64 rounded-xl bg-slate-200/70 animate-pulse" />;
  }

  // Reusable Dialogs rendered alongside whichever view is active
  const renderDialogs = () => (
    <>
      {/* SuperAdmin Edit Client Modal */}
      <Modal
        open={Boolean(editingClient)}
        title={`Edit Client — ${editingClient?.companyName || ''}`}
        subtitle="SuperAdmin direct edit for corporate client details and tax registration."
        onClose={() => setEditingClient(null)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmState({ kind: 'saveClient' });
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name</label>
              <input
                type="text"
                required
                value={cCompanyName}
                onChange={(e) => setCCompanyName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">TIN Number</label>
              <input
                type="text"
                required
                value={cTin}
                onChange={(e) => setCTin(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">BIR RDO</label>
              <input
                type="text"
                required
                value={cRdo}
                onChange={(e) => setCRdo(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tax Classification</label>
              <select
                value={cTaxClass}
                onChange={(e) => setCTaxClass(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option>VAT Registered</option>
                <option>Non-VAT</option>
                <option>Large Taxpayer</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Industry</label>
              <input
                type="text"
                value={cIndustry}
                onChange={(e) => setCIndustry(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Staff</label>
              <select
                value={cStaffId}
                onChange={(e) => setCStaffId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="">Unassigned</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Person</label>
              <input
                type="text"
                value={cContactPerson}
                onChange={(e) => setCContactPerson(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
              <input
                type="text"
                value={cContactPhone}
                onChange={(e) => setCContactPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={cStatus}
                onChange={(e) => setCStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option>Active</option>
                <option>At Risk</option>
                <option>Onboarding</option>
                <option>Suspended</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Address</label>
              <input
                type="text"
                value={cAddress}
                onChange={(e) => setCAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Compliance %</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={cComplianceRate}
                onChange={(e) => setCComplianceRate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditingClient(null)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1c355e] text-white text-xs font-semibold hover:bg-[#14294d]"
            >
              Save Client Details
            </button>
          </div>
        </form>
      </Modal>

      {/* SuperAdmin Edit User Modal */}
      <Modal
        open={Boolean(editingUser)}
        title={`Edit User — ${editingUser?.fullName || ''}`}
        subtitle="SuperAdmin direct edit for any SuperAdmin, Admin, Staff, or Client user."
        onClose={() => setEditingUser(null)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmState({ kind: 'saveUser' });
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={uFullName}
                onChange={(e) => setUFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
              <select
                value={uRole}
                onChange={(e) => setURole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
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
                value={uEmail}
                onChange={(e) => setUEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={uPhone}
                onChange={(e) => setUPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <input
                type="text"
                value={uDepartment}
                onChange={(e) => setUDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reset Password (optional)
              </label>
              <input
                type="text"
                value={uNewPassword}
                onChange={(e) => setUNewPassword(e.target.value)}
                placeholder="Leave blank to keep existing"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={uIsActive}
              onChange={(e) => setUIsActive(e.target.checked)}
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
              Save User Changes
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmState)}
        tone={confirmState?.kind === 'archive' ? 'danger' : 'primary'}
        title={
          confirmState?.kind === 'archive'
            ? `Are you sure you want to delete/archive "${confirmState.label}"?`
            : confirmState?.kind === 'saveClient'
              ? `Save changes to ${cCompanyName}?`
              : `Save changes to ${uFullName}?`
        }
        message={
          confirmState?.kind === 'archive'
            ? 'This item will be removed from active views immediately.'
            : 'Please double-check all modified fields before updating the live SQL Server record.'
        }
        safetyNote={
          confirmState?.kind === 'archive'
            ? 'No data is permanently lost. This record is safely moved to the Archive & Recovery Center so an Admin or SuperAdmin can revert it in case of emergency.'
            : undefined
        }
        confirmLabel={
          confirmState?.kind === 'archive' ? 'Yes, Archive Safely' : 'Yes, Save Changes'
        }
        requireDoubleCheck={confirmState?.kind === 'archive'}
        showReasonInput={confirmState?.kind === 'archive'}
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </>
  );

  // 1. Submissions / My Compliance / Reports
  if (['submissions', 'compliance', 'reports'].includes(tabId)) {
    const filtered = filings.filter((f) => {
      const matchStatus = statusFilter === 'ALL' || f.status === statusFilter;
      const matchQ =
        !q ||
        `${f.companyName} ${f.formCode} ${f.formName} ${f.periodLabel} ${f.status}`
          .toLowerCase()
          .includes(q);
      return matchStatus && matchQ;
    });

    const totalTaxDue = filtered.reduce((acc, f) => acc + f.taxDueAmount, 0);

    return (
      <>
        <SurfaceCard
          title={
            tabId === 'reports'
              ? 'Tax Compliance & Remittance Summary Report'
              : tabId === 'compliance'
                ? 'My BIR Tax Compliance Ledger'
                : 'Tax Return Submissions & Filings'
          }
          subtitle={`Showing ${filtered.length} returns · Total Tax Remittance: ${formatPeso(totalTaxDue)}`}
          icon={
            tabId === 'reports' ? (
              <BarChart3 className="w-5 h-5" />
            ) : (
              <FileCheck2 className="w-5 h-5" />
            )
          }
          headerRight={
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="Filed">Filed</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Scheduled">Scheduled</option>
              <option value="In Review">In Review</option>
              <option value="Action Required">Action Required</option>
              <option value="Overdue">Overdue</option>
            </select>
          }
          bodyClassName="p-0 overflow-x-auto"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                {user.role !== 'Client' && <th className="py-2.5 px-4">Client</th>}
                <th className="py-2.5 px-4">Return / BIR Form</th>
                <th className="py-2.5 px-3">Period</th>
                <th className="py-2.5 px-3">Due Date</th>
                <th className="py-2.5 px-3">Submitted On</th>
                <th className="py-2.5 px-3">Tax Amount</th>
                <th className="py-2.5 px-3">Status</th>
                {canArchiveCompliance && <th className="py-2.5 px-4 text-right">Archive</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/60">
                  {user.role !== 'Client' && (
                    <td className="py-3 px-4 font-bold text-slate-800">{f.companyName}</td>
                  )}
                  <td className="py-3 px-4 font-semibold text-slate-800">{f.displayTitle}</td>
                  <td className="py-3 px-3 text-slate-600">{f.periodLabel}</td>
                  <td className="py-3 px-3 text-slate-600">{formatDateShort(f.dueDate)}</td>
                  <td className="py-3 px-3 text-slate-600">{formatDateShort(f.submittedAt)}</td>
                  <td className="py-3 px-3 font-medium text-slate-700">
                    {formatPeso(f.taxDueAmount)}
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge label={f.status} />
                  </td>
                  {canArchiveCompliance && (
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            kind: 'archive',
                            entityType: 'TaxFiling',
                            entityId: f.id,
                            label: `${f.displayTitle} (${f.periodLabel})`,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold"
                      >
                        <Archive className="w-3 h-3" />
                        Archive
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </SurfaceCard>
        {renderDialogs()}
      </>
    );
  }

  // 2. Tax Calendar
  if (tabId === 'calendar') {
    const sorted = [...filings].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    return (
      <SurfaceCard
        title="BIR Tax Compliance Calendar (FY 2026)"
        subtitle="Chronological schedule of statutory VAT, Withholding, EWT, and Income Tax due dates"
        icon={<CalendarDays className="w-5 h-5" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sorted.map((f) => {
            const badge = formatMonthDayBadge(f.dueDate);
            return (
              <div
                key={f.id}
                className="rounded-xl border border-slate-200 p-4 flex items-start gap-3.5 bg-white hover:border-brand-indigo/40 transition"
              >
                <div className="w-12 h-12 rounded-lg bg-[#eef2ff] border border-[#c7d2fe] text-[#1c355e] flex flex-col items-center justify-center shrink-0">
                  <span className="text-[10px] font-bold">{badge.month}</span>
                  <span className="text-base font-extrabold leading-none">{badge.day}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold text-slate-800">{f.displayTitle}</div>
                    <StatusBadge label={f.status} />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {f.companyName} · Period: {f.periodLabel}
                  </div>
                  {f.remarks && (
                    <div className="text-[11px] text-slate-600 mt-1.5 line-clamp-2">{f.remarks}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </SurfaceCard>
    );
  }

  // 3. Tasks & Requests
  if (tabId === 'tasks') {
    return (
      <>
        <SurfaceCard
          title="Tasks & Client Compliance Requests"
          subtitle="Check items off as completed or safely archive obsolete requests"
          icon={<CheckSquare className="w-5 h-5" />}
          bodyClassName="p-0"
        >
          <div className="divide-y divide-slate-100">
            {tasks.map((t) => (
              <div
                key={t.id}
                className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-slate-50/60"
              >
                <label className="flex items-start gap-3 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={t.isCompleted}
                    onChange={async () => {
                      await api.toggleTask(t.id, !t.isCompleted);
                      await loadData();
                    }}
                    className="mt-1 w-4 h-4 rounded border-slate-300 text-[#1c355e]"
                  />
                  <div>
                    <div
                      className={`text-sm font-semibold ${
                        t.isCompleted ? 'line-through text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {t.title}
                    </div>
                    {t.description && (
                      <p className="text-xs text-slate-500 mt-0.5">{t.description}</p>
                    )}
                    <div className="text-[11px] text-slate-400 mt-1">
                      {t.companyName} · {t.category} · Due {formatDateShort(t.dueDate)}
                    </div>
                  </div>
                </label>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge label={t.priority} />
                  <StatusBadge label={t.status} />
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        kind: 'archive',
                        entityType: 'ComplianceTask',
                        entityId: t.id,
                        label: t.title,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
                  >
                    <Archive className="w-3 h-3" />
                    Archive
                  </button>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
        {renderDialogs()}
      </>
    );
  }

  // 4. Documents Vault
  if (tabId === 'documents') {
    return (
      <>
        <div className="space-y-4">
          {user.role === 'Client' && (
            <SurfaceCard title="Quick Upload Supporting Document" icon={<Upload className="w-5 h-5" />}>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newDocName.trim()) return;
                  await api.uploadDocumentRecord({
                    fileName: newDocName.trim(),
                    category: newDocCategory,
                    fileSizeBytes: 184320,
                  });
                  setNewDocName('');
                  await loadData();
                }}
                className="flex flex-wrap items-center gap-3"
              >
                <input
                  type="text"
                  required
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  placeholder="File name (e.g., Q2_2026_InputVAT_Receipts.pdf)"
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <select
                  value={newDocCategory}
                  onChange={(e) => setNewDocCategory(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option>Sales &amp; Purchases</option>
                  <option>VAT Reconciliation</option>
                  <option>Withholding Alphalist</option>
                  <option>BIR Receipt</option>
                  <option>Supporting Document</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1c355e] text-white text-xs font-semibold hover:bg-[#14294d]"
                >
                  Upload
                </button>
              </form>
            </SurfaceCard>
          )}

          <SurfaceCard
            title="Compliance Document Vault"
            icon={<FolderOpen className="w-5 h-5" />}
            bodyClassName="p-0 overflow-x-auto"
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-2.5 px-4">File Name</th>
                  <th className="py-2.5 px-3">Client</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Size</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-4 text-right">Archive</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {docs.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-semibold text-slate-800">{d.fileName}</td>
                    <td className="py-3 px-3 text-slate-600">{d.companyName}</td>
                    <td className="py-3 px-3 text-slate-600">{d.category}</td>
                    <td className="py-3 px-3 text-slate-500">{formatFileSize(d.fileSizeBytes)}</td>
                    <td className="py-3 px-3">
                      <StatusBadge label={d.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            kind: 'archive',
                            entityType: 'ClientDocument',
                            entityId: d.id,
                            label: d.fileName,
                          })
                        }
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
        </div>
        {renderDialogs()}
      </>
    );
  }

  // 5. Clients Directory or Client Profile (SuperAdmin can Edit & Archive all clients!)
  if (tabId === 'clients' || tabId === 'profile') {
    return (
      <>
        <SurfaceCard
          title={tabId === 'profile' ? 'Client Corporate & BIR Profile' : 'Client Organizations'}
          subtitle={
            isSuperAdmin
              ? 'SuperAdmin can edit any client profile or archive records with emergency recovery'
              : undefined
          }
          icon={
            tabId === 'profile' ? (
              <UserCircle className="w-5 h-5" />
            ) : (
              <Building2 className="w-5 h-5" />
            )
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clients.map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 p-5 bg-white space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{c.companyName}</h3>
                    <p className="text-xs text-slate-500">{c.industry || 'Corporate Taxpayer'}</p>
                  </div>
                  <StatusBadge label={c.status} />
                </div>
                <dl className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-slate-100">
                  <div>
                    <dt className="text-slate-400 font-medium">TIN Number</dt>
                    <dd className="font-semibold text-slate-800">{c.tinNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 font-medium">BIR RDO</dt>
                    <dd className="font-semibold text-slate-800">{c.rdoCode}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 font-medium">Tax Classification</dt>
                    <dd className="font-semibold text-slate-800">{c.taxClassification}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 font-medium">Assigned Staff</dt>
                    <dd className="font-semibold text-slate-800">
                      {c.assignedStaffName || 'Unassigned'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-400 font-medium">Registered Address</dt>
                    <dd className="font-medium text-slate-700">{c.businessAddress || '—'}</dd>
                  </div>
                </dl>

                {(isSuperAdmin || user.role === 'Admin') && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => openEditClient(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit Client
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          kind: 'archive',
                          entityType: 'Client',
                          entityId: c.id,
                          label: c.companyName,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      Archive
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </SurfaceCard>
        {renderDialogs()}
      </>
    );
  }

  // 6. Users & Team (SuperAdmin can Edit & Archive all users, admins, staffs, and clients!)
  if (tabId === 'users') {
    return (
      <>
        <SurfaceCard
          title="Platform Users & Team Directory"
          subtitle={
            isSuperAdmin
              ? 'SuperAdmin can edit any user, staff, admin, or client account directly'
              : undefined
          }
          icon={<Users className="w-5 h-5" />}
          bodyClassName="p-0 overflow-x-auto"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-2.5 px-4">Full Name</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Status</th>
                {isSuperAdmin && <th className="py-2.5 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-bold text-slate-800">{u.fullName}</td>
                  <td className="py-3 px-3 text-slate-600">{u.email}</td>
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
                  {isSuperAdmin && (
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
                        onClick={() =>
                          setConfirmState({
                            kind: 'archive',
                            entityType: 'User',
                            entityId: u.id,
                            label: `${u.fullName} (${u.email})`,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold"
                      >
                        <Archive className="w-3 h-3" />
                        Archive
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </SurfaceCard>
        {renderDialogs()}
      </>
    );
  }

  // 7. BIR Form Catalog (SuperAdmin)
  if (tabId === 'forms') {
    return (
      <SurfaceCard
        title="BIR Tax Form Templates Catalog"
        subtitle="Master filing definitions maintained in dbo.TaxFormTypes"
        icon={<FileSpreadsheet className="w-5 h-5" />}
        bodyClassName="p-0 overflow-x-auto"
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
              <th className="py-2.5 px-4">Form Code</th>
              <th className="py-2.5 px-3">Return Name</th>
              <th className="py-2.5 px-3">Frequency</th>
              <th className="py-2.5 px-3">Default Due Day</th>
              <th className="py-2.5 px-4">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {forms.map((ft) => (
              <tr key={ft.id} className="hover:bg-slate-50/60">
                <td className="py-3 px-4 font-bold text-[#1c355e]">BIR Form {ft.formCode}</td>
                <td className="py-3 px-3 font-semibold text-slate-800">{ft.formName}</td>
                <td className="py-3 px-3">
                  <StatusBadge label={ft.frequency} tone="blue" />
                </td>
                <td className="py-3 px-3 text-slate-600">Day {ft.defaultDueDay}</td>
                <td className="py-3 px-4 text-slate-600">{ft.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </SurfaceCard>
    );
  }

  // 8. Audit Logs (SuperAdmin)
  if (tabId === 'audit') {
    return (
      <SurfaceCard
        title="System Security & Compliance Audit Trail"
        subtitle="Full chronological log from dbo.AuditLogs"
        icon={<Activity className="w-5 h-5" />}
        bodyClassName="p-0 overflow-x-auto"
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
              <th className="py-2.5 px-4">Timestamp</th>
              <th className="py-2.5 px-3">Actor</th>
              <th className="py-2.5 px-3">Role</th>
              <th className="py-2.5 px-3">Action</th>
              <th className="py-2.5 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {logs.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50/60">
                <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                  {formatDateShort(l.createdAt)}
                </td>
                <td className="py-3 px-3 font-semibold text-slate-800">{l.userEmail || 'System'}</td>
                <td className="py-3 px-3">
                  <StatusBadge label={l.userRole || 'System'} />
                </td>
                <td className="py-3 px-3 font-semibold text-[#1c355e]">{l.action}</td>
                <td className="py-3 px-4 text-slate-600">{l.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </SurfaceCard>
    );
  }

  // 9. Support / Contact Tax Team
  return (
    <SurfaceCard
      title="Double V Tax Advisory Support Desk"
      subtitle="Need assistance with BIR Form 2550Q, 1601EQ, or eFPS filings? Reach our compliance team."
      icon={<Headphones className="w-5 h-5" />}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 p-5 bg-slate-50/60">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1c355e]">
            <Mail className="w-4 h-4" />
            Dedicated Tax Advisory Email
          </div>
          <p className="text-xs text-slate-600 mt-1.5">
            compliance@doublev.ph — Average response time under 2 business hours during filing week.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 p-5 bg-slate-50/60">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1c355e]">
            <Phone className="w-4 h-4" />
            Compliance Operations Hotline
          </div>
          <p className="text-xs text-slate-600 mt-1.5">
            +63 (02) 8555-0190 · Mon–Fri, 8:30 AM – 6:00 PM PHT
          </p>
        </div>
      </div>
    </SurfaceCard>
  );
};
