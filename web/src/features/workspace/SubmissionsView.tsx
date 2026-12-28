import React, { useCallback, useEffect, useState } from 'react';
import { Archive } from 'lucide-react';
import { api } from '../../services/api';
import type { AuthUser, TaxFiling } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Button } from '../../design-system/components/Button';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import {
  formatDateShort,
  formatMonthDayBadge,
  formatPeso,
  getCurrentFiscalYear,
  getRelativeDueBadge,
} from '../../utils/format';

interface SubmissionsViewProps {
  mode: 'submissions' | 'compliance' | 'reports' | 'calendar';
  user: AuthUser;
  searchQuery: string;
  onDataChanged?: () => void;
}

export const SubmissionsView: React.FC<SubmissionsViewProps> = ({
  mode,
  user,
  searchQuery,
  onDataChanged,
}) => {
  const { notify } = useToast();
  const [filings, setFilings] = useState<TaxFiling[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [archiveTarget, setArchiveTarget] = useState<TaxFiling | null>(null);
  const [archiving, setArchiving] = useState(false);

  const canArchive = user.role !== 'Client';

  useEffect(() => {
    setStatusFilter('All');
  }, [mode]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getFilings();
      setFilings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load tax filings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmArchive = async (reason?: string) => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await api.archiveItem({
        entityType: 'TaxFiling',
        entityId: archiveTarget.id,
        reason: reason || 'Archived from tax filings ledger',
      });
      setArchiveTarget(null);
      await load();
      onDataChanged?.();
      notify(`Archived ${archiveTarget.formCode} (${archiveTarget.periodLabel}).`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to archive filing.', 'error');
    } finally {
      setArchiving(false);
    }
  };

  if (loading && !filings.length) return <LoadingState label="Loading BIR filings…" />;
  if (error && !filings.length) return <ErrorState message={error} onRetry={load} />;

  const q = searchQuery.trim().toLowerCase();
  const filtered = filings.filter((f) => {
    const matchesStatus = statusFilter === 'All' || f.status === statusFilter;
    const matchesQuery =
      !q ||
      `${f.companyName} ${f.formCode} ${f.formName} ${f.periodLabel} ${f.status} ${f.referenceNumber ?? ''}`
        .toLowerCase()
        .includes(q);
    return matchesStatus && matchesQuery;
  });

  if (mode === 'calendar') {
    const fiscalYear = getCurrentFiscalYear();
    return (
      <SurfaceCard
        title={`BIR statutory tax calendar (FY ${fiscalYear})`}
        subtitle="Chronological schedule of due dates across VAT, withholding, and income tax returns."
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No scheduled filings"
            description="No tax deadlines match the current search filter."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((f) => {
              const badge = formatMonthDayBadge(f.dueDate);
              const rel = getRelativeDueBadge(f.dueDate);
              return (
                <div
                  key={f.id}
                  className="rounded-xl border border-surface-border bg-surface-card p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-lg border border-surface-border bg-surface-raised flex flex-col items-center justify-center shrink-0">
                      <span className="text-[11px] font-medium text-ink-muted leading-none">
                        {badge.month}
                      </span>
                      <span className="text-sm font-mono font-medium text-ink-primary dv-num">
                        {badge.day}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-ink-primary">
                        <span className="font-mono text-xs text-brand-navy mr-1.5">
                          {f.formCode}
                        </span>
                        {f.formName}
                      </div>
                      <div className="text-xs text-ink-muted mt-0.5 truncate">
                        {f.companyName} · {f.periodLabel}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-surface-border text-xs">
                    <span className="font-mono text-ink-secondary dv-num">
                      {formatPeso(f.taxDueAmount)}
                    </span>
                    <div className="flex items-center gap-2">
                      {f.status !== 'Filed' && (
                        <span className="text-ink-muted">{rel.label}</span>
                      )}
                      <StatusBadge label={f.status} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SurfaceCard>
    );
  }

  const title =
    mode === 'reports'
      ? 'Tax compliance reports'
      : mode === 'compliance'
        ? 'Compliance standing'
        : 'BIR filings & submissions';

  return (
    <>
      <SurfaceCard
        title={title}
        subtitle="Track return statuses, filing references, and tax due amounts."
        headerRight={
          <div className="flex items-center gap-2">
            <label htmlFor="filings-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="filings-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-surface-border bg-surface-card px-2.5 text-xs font-medium text-ink-primary"
            >
              <option value="All">All statuses</option>
              <option value="Filed">Filed</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Scheduled">Scheduled</option>
              <option value="In Review">In Review</option>
              <option value="Action Required">Action Required</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>
        }
        bodyClassName="p-0"
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No filings found"
            description="Try adjusting your status filter or search query."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                  <th className="py-3 px-5 font-medium">Return</th>
                  {user.role !== 'Client' && <th className="py-3 px-4 font-medium">Client</th>}
                  <th className="py-3 px-4 font-medium">Period</th>
                  <th className="py-3 px-4 font-medium">Due date</th>
                  <th className="py-3 px-4 font-medium text-right">Tax due</th>
                  <th className="py-3 px-4 font-medium">Reference</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  {canArchive && <th className="py-3 px-5 font-medium text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-sm">
                {filtered.map((f) => (
                  <tr key={f.id} className="hover:bg-surface-raised/60 transition-colors">
                    <td className="py-3 px-5">
                      <span className="font-mono text-xs font-medium text-brand-navy mr-1.5">
                        {f.formCode}
                      </span>
                      <span className="font-medium text-ink-primary">{f.formName}</span>
                    </td>
                    {user.role !== 'Client' && (
                      <td className="py-3 px-4 text-ink-secondary">{f.companyName}</td>
                    )}
                    <td className="py-3 px-4 text-ink-secondary whitespace-nowrap">
                      {f.periodLabel}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-ink-secondary dv-num whitespace-nowrap">
                      {formatDateShort(f.dueDate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-ink-primary dv-num whitespace-nowrap">
                      {formatPeso(f.taxDueAmount)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-ink-muted whitespace-nowrap">
                      {f.referenceNumber || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge label={f.status} />
                    </td>
                    {canArchive && (
                      <td className="py-3 px-5 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setArchiveTarget(f)}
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

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive tax filing"
        description={
          archiveTarget
            ? `Move ${archiveTarget.formCode} (${archiveTarget.periodLabel}) for ${archiveTarget.companyName} to Archive & Recovery?`
            : ''
        }
        confirmLabel="Archive filing"
        variant="danger"
        requireReason
        busy={archiving}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
      />
    </>
  );
};

