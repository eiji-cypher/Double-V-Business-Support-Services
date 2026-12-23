import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Plus,
  UserCheck,
} from 'lucide-react';
import { api } from '../../services/api';
import type { AdminDashboardData, ClientSummary, TaxFiling, TaxFormType } from '../../types';
import { KpiCard } from '../../design-system/components/KpiCard';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Modal } from '../../design-system/components/Modal';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { formatDateShort, formatPeso } from '../../utils/format';

interface AdminDashboardProps {
  userName: string;
  onNavigateTab: (tabId: string) => void;
  onDataChanged?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  userName,
  onNavigateTab,
  onDataChanged,
}) => {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [taxForms, setTaxForms] = useState<TaxFormType[]>([]);
  const [pendingProfileCount, setPendingProfileCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  // Create Filing form state
  const [clientId, setClientId] = useState<number>(0);
  const [taxFormTypeId, setTaxFormTypeId] = useState<number>(0);
  const [periodLabel, setPeriodLabel] = useState('Q3 2026');
  const [dueDate, setDueDate] = useState('2026-10-25');
  const [taxDueAmount, setTaxDueAmount] = useState('0');

  // Confirmation dialog state
  const [confirmAction, setConfirmAction] = useState<
    | { kind: 'approveFiling'; filing: TaxFiling }
    | { kind: 'archiveFiling'; filing: TaxFiling }
    | { kind: 'archiveClient'; client: ClientSummary }
    | { kind: 'assignStaff'; client: ClientSummary; staffId: number | null; staffName: string }
    | null
  >(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [dash, forms, pendingReqs] = await Promise.all([
        api.getAdminDashboard(2026),
        api.getTaxForms(),
        api.getProfileChangeRequests('Pending'),
      ]);
      setData(dash);
      setTaxForms(forms);
      setPendingProfileCount(pendingReqs.length);
      if (dash.clients.length && !clientId) setClientId(dash.clients[0].id);
      if (forms.length && !taxFormTypeId) setTaxFormTypeId(forms[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleConfirm = async (reason?: string) => {
    if (!confirmAction) return;
    setBusy(true);
    try {
      if (confirmAction.kind === 'approveFiling') {
        const f = confirmAction.filing;
        const refNo = `EFPS-2026-${String(f.id).padStart(4, '0')}-${f.formCode}`;
        await api.updateFilingStatus(f.id, {
          status: 'Filed',
          referenceNumber: refNo,
          remarks: 'Approved & transmitted by Admin Operations.',
        });
      } else if (confirmAction.kind === 'archiveFiling') {
        await api.archiveItem({
          entityType: 'TaxFiling',
          entityId: confirmAction.filing.id,
          reason,
        });
      } else if (confirmAction.kind === 'archiveClient') {
        await api.archiveItem({
          entityType: 'Client',
          entityId: confirmAction.client.id,
          reason,
        });
      } else if (confirmAction.kind === 'assignStaff') {
        await api.assignStaff(confirmAction.client.id, confirmAction.staffId);
      }
      setConfirmAction(null);
      await load();
      onDataChanged?.();
    } finally {
      setBusy(false);
    }
  };

  const handleScheduleFiling = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createFiling({
      clientId,
      taxFormTypeId,
      fiscalYear: 2026,
      periodLabel,
      dueDate,
      taxDueAmount: Number(taxDueAmount) || 0,
      status: 'Upcoming',
      remarks: 'Scheduled by Admin Operations.',
    });
    setScheduleOpen(false);
    await load();
    onDataChanged?.();
  };

  if (loading || !data) {
    return <div className="h-64 rounded-xl bg-slate-200/70 animate-pulse" />;
  }

  return (
    <div className="space-y-5">
      {/* Admin Hero Banner */}
      <div className="dv-glass-hero rounded-xl px-6 py-5 text-white shadow-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Admin Operations Overview — {userName}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-blue-100/90">
            Oversee firm-wide client compliance rates, approve profile changes, assign staff, and
            approve BIR returns.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('profile-approvals')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold transition"
          >
            <UserCheck className="w-4 h-4" />
            Profile Approvals
            {pendingProfileCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-[#1c355e] text-[10px] font-extrabold">
                {pendingProfileCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setScheduleOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#1c355e] text-xs font-bold shadow hover:bg-blue-50 transition"
          >
            <Plus className="w-4 h-4" />
            Schedule BIR Filing
          </button>
        </div>
      </div>

      {/* Pending Profile Change Requests Alert Banner */}
      {pendingProfileCount > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-amber-900 font-medium">
            <strong>{pendingProfileCount}</strong> Client or Staff profile update request(s) are
            waiting for your Admin approval.
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('profile-approvals')}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition"
          >
            Review Now
          </button>
        </div>
      )}

      {/* 5 Firm Operations KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <KpiCard
          variant="navy"
          icon={<CalendarCheck className="w-7 h-7" />}
          value={`${data.averageComplianceRate}%`}
          label="Avg Compliance Rate"
          sublabel={`${data.totalClients} Active Clients`}
          onClick={() => onNavigateTab('clients')}
        />
        <KpiCard
          variant="green"
          icon={<CheckCircle2 className="w-7 h-7" />}
          value={data.totalFiledReturns}
          label="Filed Returns"
          sublabel="Firm YTD"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          variant="amber"
          icon={<Clock className="w-7 h-7" />}
          value={data.pendingFilings}
          label="Pending / In Review"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          variant="red"
          icon={<AlertTriangle className="w-7 h-7" />}
          value={data.actionRequiredFilings}
          label="Action Required"
        />
        <KpiCard
          variant="lavender"
          icon={<FileText className="w-7 h-7" />}
          value={data.openClientRequests}
          label="Open Client Requests"
          onClick={() => onNavigateTab('tasks')}
        />
      </div>

      {/* Client Portfolio & Staff Assignment */}
      <SurfaceCard
        title="Client Compliance Directory & Staff Assignments"
        subtitle="Reassign compliance officers or safely archive inactive client accounts"
        icon={<Building2 className="w-5 h-5" />}
        bodyClassName="p-0 overflow-x-auto"
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
              <th className="py-2.5 px-4">Company</th>
              <th className="py-2.5 px-3">TIN / RDO</th>
              <th className="py-2.5 px-3">Compliance</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Assigned Staff</th>
              <th className="py-2.5 px-4 text-right">Archive</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {data.clients.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/60">
                <td className="py-3 px-4">
                  <div className="font-bold text-slate-800">{c.companyName}</div>
                  <div className="text-[11px] text-slate-500">{c.industry || 'Corporate Taxpayer'}</div>
                </td>
                <td className="py-3 px-3 text-slate-600">
                  <div className="font-medium text-slate-700">{c.tinNumber}</div>
                  <div className="text-[11px] text-slate-500">{c.rdoCode}</div>
                </td>
                <td className="py-3 px-3">
                  <div className="font-bold text-[#1c355e]">{c.complianceRate}%</div>
                  <div className="text-[11px] text-slate-500">
                    {c.filedCount} filed · {c.actionRequiredCount} flagged
                  </div>
                </td>
                <td className="py-3 px-3">
                  <StatusBadge label={c.status} />
                </td>
                <td className="py-3 px-3">
                  <select
                    value={c.assignedStaffId ?? ''}
                    onChange={(e) => {
                      const val = e.target.value ? Number(e.target.value) : null;
                      const found = data.staffMembers.find((s) => s.id === val);
                      setConfirmAction({
                        kind: 'assignStaff',
                        client: c,
                        staffId: val,
                        staffName: found?.fullName || 'Unassigned',
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                  >
                    <option value="">Unassigned</option>
                    {data.staffMembers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ kind: 'archiveClient', client: c })}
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

      {/* Filing Approval Queue */}
      <SurfaceCard
        title="BIR Filing Approval Queue"
        subtitle="Review staff-prepared returns and approve final eFPS / eBIRForms filing"
        icon={<ClipboardCheck className="w-5 h-5" />}
        bodyClassName="p-0 overflow-x-auto"
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
              <th className="py-2.5 px-4">Client</th>
              <th className="py-2.5 px-3">Return / Period</th>
              <th className="py-2.5 px-3">Due Date</th>
              <th className="py-2.5 px-3">Tax Due</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {data.approvalQueue.map((f) => (
              <tr key={f.id} className="hover:bg-slate-50/60">
                <td className="py-3 px-4 font-bold text-slate-800">{f.companyName}</td>
                <td className="py-3 px-3 text-slate-700">
                  {f.formName} ({f.formCode}) · {f.periodLabel}
                </td>
                <td className="py-3 px-3 text-slate-600">{formatDateShort(f.dueDate)}</td>
                <td className="py-3 px-3 font-medium text-slate-700">
                  {formatPeso(f.taxDueAmount)}
                </td>
                <td className="py-3 px-3">
                  <StatusBadge label={f.status} />
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ kind: 'approveFiling', filing: f })}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                  >
                    Approve &amp; Mark Filed
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ kind: 'archiveFiling', filing: f })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                  >
                    <Archive className="w-3 h-3" />
                    Archive
                  </button>
                </td>
              </tr>
            ))}
            {!data.approvalQueue.length && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400">
                  All scheduled BIR filings are up to date.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </SurfaceCard>

      <Modal
        open={scheduleOpen}
        title="Schedule New BIR Tax Filing"
        subtitle="Add an upcoming compliance return for a client organization."
        onClose={() => setScheduleOpen(false)}
      >
        <form onSubmit={handleScheduleFiling} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Client</label>
            <select
              value={clientId}
              onChange={(e) => setClientId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {data.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">BIR Form</label>
              <select
                value={taxFormTypeId}
                onChange={(e) => setTaxFormTypeId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {taxForms.map((tf) => (
                  <option key={tf.id} value={tf.id}>
                    {tf.formCode} — {tf.formName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Period</label>
              <input
                type="text"
                required
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estimated Tax Due (PHP)
              </label>
              <input
                type="number"
                step="0.01"
                value={taxDueAmount}
                onChange={(e) => setTaxDueAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setScheduleOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1c355e] text-white text-xs font-semibold hover:bg-[#14294d]"
            >
              Save Schedule
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        tone={
          confirmAction?.kind === 'archiveClient' || confirmAction?.kind === 'archiveFiling'
            ? 'danger'
            : confirmAction?.kind === 'assignStaff'
              ? 'warning'
              : 'primary'
        }
        title={
          confirmAction?.kind === 'approveFiling'
            ? `Approve and mark ${confirmAction.filing.formCode} as Filed?`
            : confirmAction?.kind === 'archiveFiling'
              ? `Are you sure you want to archive ${confirmAction.filing.displayTitle}?`
              : confirmAction?.kind === 'archiveClient'
                ? `Are you sure you want to archive ${confirmAction.client.companyName}?`
                : confirmAction?.kind === 'assignStaff'
                  ? `Reassign ${confirmAction.client.companyName} to ${confirmAction.staffName}?`
                  : ''
        }
        message={
          confirmAction?.kind === 'approveFiling'
            ? `This will record an eFPS filing confirmation for ${confirmAction.filing.companyName} (${confirmAction.filing.periodLabel}).`
            : confirmAction?.kind === 'archiveFiling'
              ? `This filing for ${confirmAction.filing.companyName} will be hidden from active compliance lists.`
              : confirmAction?.kind === 'archiveClient'
                ? 'This client organization will be moved out of active operations dashboards.'
                : 'Confirm that you want to update the assigned compliance officer for this client.'
        }
        safetyNote={
          confirmAction?.kind === 'archiveClient' || confirmAction?.kind === 'archiveFiling'
            ? 'Nothing is permanently deleted. You can revert this action anytime in the Archive & Recovery Center.'
            : undefined
        }
        confirmLabel={
          confirmAction?.kind === 'approveFiling'
            ? 'Yes, Approve & Mark Filed'
            : confirmAction?.kind === 'assignStaff'
              ? 'Yes, Update Assignment'
              : 'Yes, Archive Record'
        }
        requireDoubleCheck={
          confirmAction?.kind === 'archiveClient' || confirmAction?.kind === 'archiveFiling'
        }
        showReasonInput={
          confirmAction?.kind === 'archiveClient' || confirmAction?.kind === 'archiveFiling'
        }
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
};
