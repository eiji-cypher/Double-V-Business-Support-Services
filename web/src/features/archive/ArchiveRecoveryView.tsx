import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { api } from '../../services/api';
import type { ArchiveEntityType, ArchivedRecord } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { Button } from '../../design-system/components/Button';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import { formatDateShort } from '../../utils/format';

interface ArchiveRecoveryViewProps {
  searchQuery?: string;
  onDataChanged?: () => void;
}

const ENTITY_OPTIONS: { value: '' | ArchiveEntityType; label: string }[] = [
  { value: '', label: 'All archived records' },
  { value: 'User', label: 'Users' },
  { value: 'Client', label: 'Client organizations' },
  { value: 'TaxFiling', label: 'BIR tax filings' },
  { value: 'ComplianceTask', label: 'Compliance tasks' },
  { value: 'ClientDocument', label: 'Client documents' },
];

export const ArchiveRecoveryView: React.FC<ArchiveRecoveryViewProps> = ({
  searchQuery = '',
  onDataChanged,
}) => {
  const { notify } = useToast();
  const [records, setRecords] = useState<ArchivedRecord[]>([]);
  const [entityFilter, setEntityFilter] = useState<'' | ArchiveEntityType>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restoreTarget, setRestoreTarget] = useState<ArchivedRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await api.getArchivedRecords(entityFilter || undefined);
      setRecords(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load archived records.');
    } finally {
      setLoading(false);
    }
  }, [entityFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    setBusy(true);
    try {
      await api.restoreArchivedItem({
        entityType: restoreTarget.entityType,
        entityId: restoreTarget.entityId,
      });
      notify(`Restored "${restoreTarget.title}".`, 'success');
      setRestoreTarget(null);
      await load();
      onDataChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to restore record.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !records.length) return <LoadingState label="Loading archive vault…" />;
  if (error && !records.length) return <ErrorState message={error} onRetry={load} />;

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? records.filter((r) =>
        `${r.title} ${r.subtitle} ${r.entityType} ${r.archiveReason ?? ''}`
          .toLowerCase()
          .includes(q),
      )
    : records;

  return (
    <>
      <SurfaceCard
        title="Archive & recovery vault"
        subtitle="Soft-archived users, clients, filings, tasks, and documents retained for audit safety."
        headerRight={
          <div>
            <label htmlFor="archive-entity-filter" className="sr-only">
              Filter by record type
            </label>
            <select
              id="archive-entity-filter"
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value as '' | ArchiveEntityType)}
              className="h-8 rounded-lg border border-surface-border bg-surface-card px-2.5 text-xs font-medium text-ink-primary"
            >
              {ENTITY_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        }
        bodyClassName="p-0"
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No archived records"
            description="Records archived from active workspaces appear here and can be restored anytime."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                  <th className="py-3 px-5 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium">Record</th>
                  <th className="py-3 px-4 font-medium">Reason</th>
                  <th className="py-3 px-4 font-medium">Archived</th>
                  <th className="py-3 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-sm">
                {filtered.map((rec) => (
                  <tr
                    key={`${rec.entityType}-${rec.entityId}`}
                    className="hover:bg-surface-raised/60 transition-colors"
                  >
                    <td className="py-3 px-5">
                      <span className="inline-flex rounded-md border border-surface-border bg-surface-raised px-2 py-0.5 text-xs font-mono text-ink-secondary">
                        {rec.entityType}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-ink-primary">{rec.title}</div>
                      <div className="text-xs text-ink-muted">{rec.subtitle}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-ink-secondary">
                      {rec.archiveReason || '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs text-ink-secondary dv-num">
                        {formatDateShort(rec.archivedAt)}
                      </div>
                      <div className="text-xs text-ink-muted">
                        by {rec.archivedByName || 'System'}
                      </div>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setRestoreTarget(rec)}
                      >
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Restore
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        title="Restore archived record"
        description={
          restoreTarget
            ? `Restore "${restoreTarget.title}" (${restoreTarget.entityType} #${restoreTarget.entityId}) back to active workspaces?`
            : ''
        }
        confirmLabel="Restore record"
        busy={busy}
        onCancel={() => setRestoreTarget(null)}
        onConfirm={handleConfirmRestore}
      />
    </>
  );
};
