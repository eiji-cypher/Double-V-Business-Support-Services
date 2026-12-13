import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Clock,
  CloudUpload,
  FileText,
  Info,
  PlusCircle,
  Upload,
  Users,
  Zap,
} from 'lucide-react';
import { api } from '../../services/api';
import type { ClientDashboardData } from '../../types';
import { KpiCard } from '../../design-system/components/KpiCard';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { ComplianceTimeline } from '../../design-system/components/ComplianceTimeline';
import { Modal } from '../../design-system/components/Modal';
import {
  formatDateShort,
  formatMonthDayBadge,
  getRelativeDueBadge,
} from '../../utils/format';

interface ClientDashboardProps {
  onNavigateTab: (tabId: string) => void;
  searchQuery: string;
}

export const ClientDashboard: React.FC<ClientDashboardProps> = ({
  onNavigateTab,
  searchQuery,
}) => {
  const [fiscalYear, setFiscalYear] = useState(2026);
  const [data, setData] = useState<ClientDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [fileName, setFileName] = useState('');
  const [category, setCategory] = useState('Sales & Purchases');
  const [uploading, setUploading] = useState(false);

  const loadDashboard = async (fy: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getClientDashboard(fy);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load client dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(fiscalYear);
  }, [fiscalYear]);

  const handleToggleTask = async (taskId: number, currentCompleted: boolean) => {
    try {
      await api.toggleTask(taskId, !currentCompleted);
      await loadDashboard(fiscalYear);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Unable to update task.');
    }
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName.trim()) return;
    setUploading(true);
    try {
      await api.uploadDocumentRecord({
        fileName: fileName.trim(),
        category,
        fileSizeBytes: 245760,
      });
      setFileName('');
      setUploadOpen(false);
      await loadDashboard(fiscalYear);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 rounded-xl bg-slate-200/80" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200/80" />
          ))}
        </div>
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 h-52 rounded-xl bg-slate-200/80" />
          <div className="lg:col-span-5 h-52 rounded-xl bg-slate-200/80" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl bg-rose-50 border border-rose-200 p-6 text-sm text-rose-700">
        {error || 'Unable to display client dashboard.'}
      </div>
    );
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredDeadlines = data.upcomingDeadlines
    .filter((d) => !q || `${d.displayTitle} ${d.periodLabel} ${d.status}`.toLowerCase().includes(q))
    .slice(0, 3);
  const filteredTasks = data.myTasks
    .filter((t) => !q || `${t.title} ${t.category}`.toLowerCase().includes(q))
    .slice(0, 4);
  const filteredSubmissions = data.recentSubmissions
    .filter((s) => !q || `${s.formName} ${s.formCode} ${s.periodLabel}`.toLowerCase().includes(q))
    .slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Welcome Glass Hero Banner (Matching Sample UI) */}
      <div className="dv-glass-hero rounded-xl px-6 py-5 text-white shadow-card">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
          Welcome, {data.client.companyName}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-blue-100/90">
          Your tax compliance status and upcoming requirements at a glance.
        </p>
      </div>

      {/* 5 KPI Stat Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <KpiCard
          variant="navy"
          icon={<CalendarCheck className="w-8 h-8 stroke-[1.7]" />}
          value={`${Math.round(data.complianceRate)}%`}
          label="Compliance Rate"
          showInfo
          onClick={() => onNavigateTab('compliance')}
        />
        <KpiCard
          variant="green"
          icon={<CheckCircle2 className="w-8 h-8 stroke-[1.7]" />}
          value={data.filedReturnsYtd}
          label="Filed Returns"
          sublabel="(YTD)"
          showInfo
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          variant="amber"
          icon={<Clock className="w-8 h-8 stroke-[1.7]" />}
          value={data.upcomingFilingsCount}
          label="Upcoming Filings"
          sublabel="(Next 30 Days)"
          onClick={() => onNavigateTab('calendar')}
        />
        <KpiCard
          variant="red"
          icon={<AlertTriangle className="w-8 h-8 stroke-[1.7]" />}
          value={data.actionRequiredCount}
          label="Action Required"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          variant="lavender"
          icon={<FileText className="w-8 h-8 stroke-[1.7]" />}
          value={data.openRequestsCount}
          label="Open Requests"
          onClick={() => onNavigateTab('tasks')}
        />
      </div>

      {/* Middle Row: Compliance Timeline + Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SurfaceCard
          className="lg:col-span-7"
          title="Compliance Timeline"
          icon={<CalendarDays className="w-5 h-5" />}
          headerRight={
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-slate-400 hidden sm:block" />
              <select
                value={fiscalYear}
                onChange={(e) => setFiscalYear(Number(e.target.value))}
                className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-indigo/30"
              >
                <option value={2026}>FY 2026</option>
                <option value={2025}>FY 2025</option>
              </select>
            </div>
          }
        >
          <ComplianceTimeline items={data.timeline} />
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              TIN: <strong className="text-slate-700">{data.client.tinNumber}</strong> · RDO:{' '}
              <strong className="text-slate-700">{data.client.rdoCode}</strong>
            </span>
            <span>
              Assigned Officer:{' '}
              <strong className="text-slate-700">
                {data.client.assignedStaffName || 'Double V Tax Desk'}
              </strong>
            </span>
          </div>
        </SurfaceCard>

        <SurfaceCard
          className="lg:col-span-5"
          title="Upcoming Deadlines"
          icon={<CalendarCheck className="w-5 h-5" />}
          headerRight={
            <button
              type="button"
              onClick={() => onNavigateTab('calendar')}
              className="text-xs font-semibold text-[#2e62a6] hover:underline"
            >
              View All
            </button>
          }
          bodyClassName="p-0"
        >
          <div className="divide-y divide-slate-100">
            {filteredDeadlines.map((filing) => {
              const badge = formatMonthDayBadge(filing.dueDate);
              const rel = getRelativeDueBadge(filing.dueDate);
              const isUrgent = filing.status === 'Upcoming' || filing.status === 'Action Required';
              return (
                <div
                  key={filing.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-lg flex flex-col items-center justify-center shrink-0 border ${
                        isUrgent
                          ? 'bg-[#fdebec] border-[#f9d5d8] text-[#9b242c]'
                          : 'bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className="text-[10px] font-bold tracking-wider">{badge.month}</span>
                      <span className="text-base font-extrabold leading-none mt-0.5">
                        {badge.day}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-slate-800 truncate">
                        {filing.displayTitle}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{rel.label}</div>
                    </div>
                  </div>
                  <StatusBadge label={filing.status} />
                </div>
              );
            })}
            {!filteredDeadlines.length && (
              <div className="p-6 text-center text-xs text-slate-400">
                No upcoming deadlines found.
              </div>
            )}
          </div>
        </SurfaceCard>
      </div>

      {/* Bottom Row: My Tasks & Requests + Recent Submissions + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* My Tasks & Requests */}
        <SurfaceCard
          className="lg:col-span-4"
          title="My Tasks & Requests"
          icon={<CheckSquare className="w-5 h-5" />}
          headerRight={
            <button
              type="button"
              onClick={() => onNavigateTab('tasks')}
              className="text-xs font-semibold text-[#2e62a6] hover:underline"
            >
              View All
            </button>
          }
          bodyClassName="p-0"
        >
          <div className="divide-y divide-slate-100">
            {filteredTasks.map((task) => {
              const due = getRelativeDueBadge(task.dueDate);
              return (
                <label
                  key={task.id}
                  className="px-5 py-3.5 flex items-start justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={task.isCompleted}
                      onChange={() => handleToggleTask(task.id, task.isCompleted)}
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#1c355e] focus:ring-brand-indigo"
                    />
                    <span
                      className={`text-[13px] leading-snug ${
                        task.isCompleted
                          ? 'line-through text-slate-400'
                          : 'text-slate-700 font-medium'
                      }`}
                    >
                      {task.title}
                    </span>
                  </div>
                  <StatusBadge
                    label={task.isCompleted ? 'Completed' : due.label}
                    tone={task.isCompleted ? 'green' : due.tone}
                  />
                </label>
              );
            })}
          </div>
        </SurfaceCard>

        {/* Recent Submissions */}
        <SurfaceCard
          className="lg:col-span-5"
          title="Recent Submissions"
          icon={<CloudUpload className="w-5 h-5" />}
          headerRight={
            <button
              type="button"
              onClick={() => onNavigateTab('submissions')}
              className="text-xs font-semibold text-[#2e62a6] hover:underline"
            >
              View All
            </button>
          }
          bodyClassName="p-0 overflow-x-auto"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Return / Form</th>
                <th className="py-2.5 px-3">Period</th>
                <th className="py-2.5 px-3">Submitted On</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filteredSubmissions.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                    {sub.formName} ({sub.formCode})
                  </td>
                  <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{sub.periodLabel}</td>
                  <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                    {formatDateShort(sub.submittedAt)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <StatusBadge label={sub.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SurfaceCard>

        {/* Quick Actions (2x2 Grid matching sample UI) */}
        <SurfaceCard
          className="lg:col-span-3"
          title="Quick Actions"
          icon={<Zap className="w-5 h-5" />}
        >
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-[#eef2ff] hover:border-[#c7d2fe] text-center transition"
            >
              <Upload className="w-5 h-5 text-[#1c355e]" />
              <span className="text-xs font-semibold text-slate-700 leading-tight">
                Upload Documents
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('tasks')}
              className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-[#eef2ff] hover:border-[#c7d2fe] text-center transition"
            >
              <PlusCircle className="w-5 h-5 text-[#1c355e]" />
              <span className="text-xs font-semibold text-slate-700 leading-tight">
                Submit Information
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('support')}
              className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-[#eef2ff] hover:border-[#c7d2fe] text-center transition"
            >
              <Users className="w-5 h-5 text-[#1c355e]" />
              <span className="text-xs font-semibold text-slate-700 leading-tight">
                Contact Your Tax Team
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('calendar')}
              className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-[#eef2ff] hover:border-[#c7d2fe] text-center transition"
            >
              <CalendarDays className="w-5 h-5 text-[#1c355e]" />
              <span className="text-xs font-semibold text-slate-700 leading-tight">
                View Tax Calendar
              </span>
            </button>
          </div>
        </SurfaceCard>
      </div>

      {/* Upload Document Modal */}
      <Modal
        open={uploadOpen}
        title="Upload Compliance Document"
        subtitle="Submit supporting BIR schedules, official receipts, or alphalists to Double V."
        onClose={() => setUploadOpen(false)}
      >
        <form onSubmit={handleUploadDoc} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Document File Name
            </label>
            <input
              type="text"
              required
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="e.g., Acme_June2026_SLSP.xlsx"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-indigo/30"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option>Sales &amp; Purchases</option>
              <option>VAT Reconciliation</option>
              <option>Withholding Alphalist</option>
              <option>BIR Receipt</option>
              <option>Supporting Document</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-4 py-2 rounded-lg bg-[#1c355e] hover:bg-[#14294d] text-white text-xs font-semibold"
            >
              {uploading ? 'Uploading...' : 'Submit Document'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
