import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Upload } from 'lucide-react';
import { api } from '../../services/api';
import type { ClientDashboardData } from '../../types';
import { KpiCard } from '../../design-system/components/KpiCard';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { ComplianceTimeline } from '../../design-system/components/ComplianceTimeline';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Modal } from '../../design-system/components/Modal';
import { Button } from '../../design-system/components/Button';
import { FormField, inputBaseClass } from '../../design-system/components/FormField';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import {
  formatComplianceRate,
  formatDateShort,
  formatMonthDayBadge,
  getCurrentFiscalYear,
  getRelativeDueBadge,
} from '../../utils/format';

interface ClientDashboardProps {
  onNavigateTab: (tab: string) => void;
  searchQuery: string;
  onDataChanged?: () => void;
}

const DOC_CATEGORIES = [
  'VAT Reconciliation',
  'Sales & Purchases Listing',
  'BIR 2307 Certificates',
  'Payroll & Alphalist',
  'Audited Financial Statements',
];

export const ClientDashboard: React.FC<ClientDashboardProps> = ({
  onNavigateTab,
  searchQuery,
  onDataChanged,
}) => {
  const { notify } = useToast();
  const currentYear = getCurrentFiscalYear();
  const [fiscalYear, setFiscalYear] = useState(currentYear);
  const [data, setData] = useState<ClientDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [docName, setDocName] = useState('');
  const [docCategory, setDocCategory] = useState(DOC_CATEGORIES[0]);
  const [docSize, setDocSize] = useState(245760);
  const [docMime, setDocMime] = useState('application/pdf');
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getClientDashboard(fiscalYear);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load compliance overview.');
    } finally {
      setLoading(false);
    }
  }, [fiscalYear]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleTask = async (taskId: number, currentCompleted: boolean) => {
    try {
      await api.toggleTask(taskId, !currentCompleted);
      await load();
      onDataChanged?.();
      notify(!currentCompleted ? 'Task marked complete.' : 'Task reopened.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update task.', 'error');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocName(file.name);
    setDocSize(Math.max(1, file.size));
    setDocMime(file.type || 'application/octet-stream');
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;
    setUploading(true);
    try {
      await api.uploadDocumentRecord({
        fileName: docName.trim(),
        category: docCategory,
        fileSizeBytes: docSize,
        mimeType: docMime,
      });
      setDocName('');
      setUploadOpen(false);
      await load();
      onDataChanged?.();
      notify('Supporting document submitted for compliance review.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Document upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  if (loading && !data) return <LoadingState label="Loading client compliance ledger…" />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const q = searchQuery.trim().toLowerCase();
  const filteredDeadlines = q
    ? data.upcomingDeadlines.filter((f) =>
        `${f.displayTitle} ${f.formCode} ${f.periodLabel} ${f.status}`.toLowerCase().includes(q),
      )
    : data.upcomingDeadlines;

  const filteredTasks = q
    ? data.myTasks.filter((t) => `${t.title} ${t.category}`.toLowerCase().includes(q))
    : data.myTasks;

  const filteredSubmissions = q
    ? data.recentSubmissions.filter((s) =>
        `${s.displayTitle} ${s.formCode} ${s.periodLabel}`.toLowerCase().includes(q),
      )
    : data.recentSubmissions;

  return (
    <div className="space-y-6">
      {/* Contextual Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-medium tracking-tight text-ink-primary">
            {data.client.companyName}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              TIN <span className="font-mono text-ink-primary dv-num">{data.client.tinNumber}</span>
            </span>
            <span>RDO {data.client.rdoCode}</span>
            <span>Officer: {data.client.assignedStaffName || 'Unassigned'}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="client-fy-select" className="sr-only">
            Fiscal year
          </label>
          <select
            id="client-fy-select"
            value={fiscalYear}
            onChange={(e) => setFiscalYear(Number(e.target.value))}
            className="h-9 rounded-lg border border-surface-border bg-surface-card px-3 text-sm font-medium text-ink-primary"
          >
            <option value={currentYear}>FY {currentYear}</option>
            <option value={currentYear - 1}>FY {currentYear - 1}</option>
          </select>
          <Button variant="primary" onClick={() => setUploadOpen(true)}>
            <Upload className="w-4 h-4" strokeWidth={1.5} />
            Upload document
          </Button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <KpiCard
          tone="accent"
          value={formatComplianceRate(data.complianceRate)}
          label="Compliance rate"
          sublabel={`FY ${data.fiscalYear} standing`}
          onClick={() => onNavigateTab('reports')}
        />
        <KpiCard
          tone="positive"
          value={data.filedReturnsYtd}
          label="Filed returns"
          sublabel="Year to date"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          tone="warning"
          value={data.upcomingFilingsCount}
          label="Upcoming filings"
          sublabel="Scheduled & in review"
          onClick={() => onNavigateTab('calendar')}
        />
        <KpiCard
          tone={data.actionRequiredCount > 0 ? 'danger' : 'neutral'}
          value={data.actionRequiredCount}
          label="Action required"
          sublabel="Needs attention"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          tone="neutral"
          value={data.openRequestsCount}
          label="Open requests"
          sublabel="Pending items"
          onClick={() => onNavigateTab('tasks')}
        />
      </div>

      {/* Primary Row: Annual BIR Ledger Timeline (2/3) + Upcoming Deadlines (1/3) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SurfaceCard
          className="xl:col-span-8"
          title={`FY ${data.fiscalYear} compliance ledger`}
          subtitle="Monthly BIR filing progress across the fiscal year."
        >
          <ComplianceTimeline items={data.timeline} />
        </SurfaceCard>

        <SurfaceCard
          className="xl:col-span-4"
          title="Upcoming deadlines"
          headerRight={
            <button
              type="button"
              onClick={() => onNavigateTab('calendar')}
              className="text-xs font-medium text-brand-navy hover:underline"
            >
              View calendar
            </button>
          }
          bodyClassName="p-0"
        >
          {filteredDeadlines.length === 0 ? (
            <EmptyState
              title="No upcoming deadlines"
              description="All scheduled filings for this filter are settled."
            />
          ) : (
            <ul className="divide-y divide-surface-border">
              {filteredDeadlines.slice(0, 4).map((filing) => {
                const badge = formatMonthDayBadge(filing.dueDate);
                const rel = getRelativeDueBadge(filing.dueDate);
                return (
                  <li
                    key={filing.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-lg border border-surface-border bg-surface-raised flex flex-col items-center justify-center shrink-0">
                        <span className="text-[11px] font-medium text-ink-muted leading-none">
                          {badge.month}
                        </span>
                        <span className="text-sm font-mono font-medium text-ink-primary leading-tight dv-num">
                          {badge.day}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-ink-primary truncate">
                          <span className="font-mono text-brand-navy mr-1.5">
                            {filing.formCode}
                          </span>
                          {filing.formName}
                        </div>
                        <div className="text-xs text-ink-muted mt-0.5">
                          {filing.periodLabel} · {rel.label}
                        </div>
                      </div>
                    </div>
                    <StatusBadge label={filing.status} />
                  </li>
                );
              })}
            </ul>
          )}
        </SurfaceCard>
      </div>

      {/* Secondary Row: Tasks + Recent Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SurfaceCard
          className="lg:col-span-5"
          title="Tasks & requests"
          headerRight={
            <button
              type="button"
              onClick={() => onNavigateTab('tasks')}
              className="text-xs font-medium text-brand-navy hover:underline"
            >
              View all
            </button>
          }
          bodyClassName="p-0"
        >
          {filteredTasks.length === 0 ? (
            <EmptyState
              title="No open tasks"
              description="You have no pending document or confirmation requests."
            />
          ) : (
            <ul className="divide-y divide-surface-border">
              {filteredTasks.slice(0, 5).map((task) => {
                const rel = getRelativeDueBadge(task.dueDate);
                return (
                  <li
                    key={task.id}
                    className="px-5 py-3.5 flex items-start justify-between gap-3"
                  >
                    <label className="flex items-start gap-3 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={task.isCompleted}
                        onChange={() => handleToggleTask(task.id, task.isCompleted)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-navy"
                      />
                      <span
                        className={`text-sm leading-snug ${
                          task.isCompleted
                            ? 'line-through text-ink-muted'
                            : 'text-ink-primary'
                        }`}
                      >
                        {task.title}
                      </span>
                    </label>
                    <StatusBadge
                      label={task.isCompleted ? 'Completed' : rel.label}
                      tone={task.isCompleted ? 'green' : rel.tone}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </SurfaceCard>

        <SurfaceCard
          className="lg:col-span-7"
          title="Recent filed returns"
          headerRight={
            <button
              type="button"
              onClick={() => onNavigateTab('submissions')}
              className="text-xs font-medium text-brand-navy hover:underline"
            >
              View all
            </button>
          }
          bodyClassName="p-0"
        >
          {filteredSubmissions.length === 0 ? (
            <EmptyState
              title="No filed returns yet"
              description="Completed BIR filings for this fiscal year will appear here."
              action={
                <Button variant="secondary" size="sm" onClick={() => onNavigateTab('calendar')}>
                  <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.5} />
                  View BIR calendar
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                    <th className="py-3 px-5 font-medium">Return</th>
                    <th className="py-3 px-4 font-medium">Period</th>
                    <th className="py-3 px-4 font-medium">Reference</th>
                    <th className="py-3 px-5 font-medium text-right">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-sm">
                  {filteredSubmissions.slice(0, 6).map((item) => (
                    <tr key={item.id} className="hover:bg-surface-raised/60 transition-colors">
                      <td className="py-3 px-5">
                        <span className="font-mono text-xs font-medium text-brand-navy mr-2">
                          {item.formCode}
                        </span>
                        <span className="text-ink-primary font-medium">{item.formName}</span>
                      </td>
                      <td className="py-3 px-4 text-ink-secondary whitespace-nowrap">
                        {item.periodLabel}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-ink-muted whitespace-nowrap">
                        {item.referenceNumber || '—'}
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-xs text-ink-secondary dv-num whitespace-nowrap">
                        {formatDateShort(item.submittedAt || item.dueDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      </div>

      {/* Upload Document Modal */}
      <Modal
        open={uploadOpen}
        title="Upload compliance document"
        subtitle="Attach supporting schedules, BIR Form 2307 certificates, or reconciliations for your officer."
        onClose={() => setUploadOpen(false)}
      >
        <form onSubmit={handleUploadDoc} className="space-y-4">
          <FormField
            label="Select file"
            hint="Allowed formats: PDF, Excel, CSV, Word, PNG, JPG, ZIP (up to 25 MB)."
          >
            {(id) => (
              <input
                id={id}
                type="file"
                accept=".pdf,.xlsx,.xls,.csv,.doc,.docx,.png,.jpg,.jpeg,.zip"
                onChange={handleFileChange}
                className="block w-full text-sm text-ink-secondary file:mr-3 file:h-9 file:px-3 file:rounded-lg file:border file:border-surface-border file:bg-surface-raised file:text-xs file:font-medium file:text-ink-primary hover:file:bg-slate-200/70"
              />
            )}
          </FormField>

          <FormField label="Document file name" required>
            {(id) => (
              <input
                id={id}
                required
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="e.g., Q3_2026_VAT_Sales_Ledger.xlsx"
                className={inputBaseClass}
              />
            )}
          </FormField>

          <FormField label="Category" required>
            {(id) => (
              <select
                id={id}
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value)}
                className={inputBaseClass}
              >
                {DOC_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={uploading}>
              {uploading ? 'Submitting…' : 'Submit document'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
