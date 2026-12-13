import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Plus,
} from 'lucide-react';
import { api } from '../../services/api';
import type { AdminDashboardData, TaxFormType } from '../../types';
import { KpiCard } from '../../design-system/components/KpiCard';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Modal } from '../../design-system/components/Modal';
import { formatDateShort, formatPeso } from '../../utils/format';

interface AdminDashboardProps {
  userName: string;
  onNavigateTab: (tabId: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ userName, onNavigateTab }) => {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [taxForms, setTaxForms] = useState<TaxFormType[]>([]);
  const [loading, setLoading] = useState(true);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  // Create Filing form state
  const [clientId, setClientId] = useState<number>(0);
  const [taxFormTypeId, setTaxFormTypeId] = useState<number>(0);
  const [periodLabel, setPeriodLabel] = useState('Q3 2026');
  const [dueDate, setDueDate] = useState('2026-10-25');
  const [taxDueAmount, setTaxDueAmount] = useState('0');

  const load = async () => {
    setLoading(true);
    try {
      const [dash, forms] = await Promise.all([api.getAdminDashboard(2026), api.getTaxForms()]);
      setData(dash);
      setTaxForms(forms);
      if (dash.clients.length && !clientId) setClientId(dash.clients[0].id);
      if (forms.length && !taxFormTypeId) setTaxFormTypeId(forms[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAssignStaff = async (targetClientId: number, staffIdStr: string) => {
    const staffId = staffIdStr ? Number(staffIdStr) : null;
    await api.assignStaff(targetClientId, staffId);
    await load();
  };

  const handleApproveFiling = async (filingId: number, formCode: string) => {
    const refNo = `EFPS-2026-${String(filingId).padStart(4, '0')}-${formCode}`;
    await api.updateFilingStatus(filingId, {
      status: 'Filed',
      referenceNumber: refNo,
      remarks: 'Approved & transmitted by Admin Operations.',
    });
    await load();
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
            Oversee firm-wide client compliance rates, assign compliance staff, and approve BIR returns.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setScheduleOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#1c355e] text-xs font-bold shadow hover:bg-blue-50 transition"
        >
          <Plus className="w-4 h-4" />
          Schedule BIR Filing
        </button>
      </div>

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
        subtitle="Reassign compliance officers directly from this grid"
        icon={<Building2 className="w-5 h-5" />}
        bodyClassName="p-0 overflow-x-auto"
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
              <th className="py-2.5 px-4">Company</th>
              <th className="py-2.5 px-3">TIN / RDO</th>
              <th className="py-2.5 px-3">Tax Class</th>
              <th className="py-2.5 px-3">Compliance</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-4">Assigned Staff</th>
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
                <td className="py-3 px-3 text-slate-600">{c.taxClassification}</td>
                <td className="py-3 px-3">
                  <div className="font-bold text-[#1c355e]">{c.complianceRate}%</div>
                  <div className="text-[11px] text-slate-500">
                    {c.filedCount} filed · {c.actionRequiredCount} flagged
                  </div>
                </td>
                <td className="py-3 px-3">
                  <StatusBadge label={c.status} />
                </td>
                <td className="py-3 px-4">
                  <select
                    value={c.assignedStaffId ?? ''}
                    onChange={(e) => handleAssignStaff(c.id, e.target.value)}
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
              <th className="py-2.5 px-4 text-right">Approval</th>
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
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleApproveFiling(f.id, f.formCode)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                  >
                    Approve &amp; Mark Filed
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
    </div>
  );
};
