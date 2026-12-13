import React, { useEffect, useState } from 'react';
import { ArchiveRestore, RotateCcw, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import type { ArchiveEntityType, ArchivedRecord } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { formatDateShort } from '../../utils/format';

interface ArchiveRecoveryViewProps {
  onDataChanged?: () => void;
}

const ENTITY_LABELS: Record<ArchiveEntityType, string> = {
  User: 'User Account',
  Client: 'Client Organization',
  TaxFiling: 'Tax Filing',
  ComplianceTask: 'Compliance Task',
  ClientDocument: 'Client Document',
};

export const ArchiveRecoveryView: React.FC<ArchiveRecoveryViewProps> = ({ onDataChanged }) => {
  const [records, setRecords] = useState<ArchivedRecord[]>([]);
  const [filter, setFilter] = useState<'ALL' | ArchiveEntityType>('ALL');
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(false);
  const [target, setTarget] = useState<ArchivedRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await api.getArchivedRecords(filter === 'ALL' ? undefined : filter);
      setRecords(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filter]);

  const handleConfirmRestore = async () => {
    if (!target) return;
    setRestoring(true);
    try {
      await api.restoreArchivedItem({
        entityType: target.entityType,
        entityId: target.entityId,
      });
      setNotice(`Restored "${target.title}" back to active status.`);
      setTarget(null);
      await load();
      onDataChanged?.();
    } finally {
      setRestoring(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-xl bg-slate-200/70 animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-blue-200 bg-blue-50/80 px-5 py-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#1c355e] shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 leading-relaxed">
          <strong className="text-[#1c355e]">Emergency Archive &amp; Recovery Center:</strong>{' '}
          Nothing deleted in Double V is permanently destroyed. Any accidentally archived user,
          client, BIR filing, task, or document appears here and can be reverted immediately.
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}

      <SurfaceCard
        title="Archived Records Vault"
        subtitle={`${records.length} recoverable item(s)`}
        icon={<ArchiveRestore className="w-5 h-5" />}
        headerRight={
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as 'ALL' | ArchiveEntityType)}
            className="text-xs font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
          >
            <option value="ALL">All Categories</option>
            <option value="User">Users</option>
            <option value="Client">Clients</option>
            <option value="TaxFiling">Tax Filings</option>
            <option value="ComplianceTask">Tasks</option>
            <option value="ClientDocument">Documents</option>
          </select>
        }
        bodyClassName="p-0 overflow-x-auto"
      >
        {records.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No archived records right now. Anything removed by users will be safely stored here for
            recovery.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-2.5 px-4">Type</th>
                <th className="py-2.5 px-3">Record</th>
                <th className="py-2.5 px-3">Reason</th>
                <th className="py-2.5 px-3">Archived By</th>
                <th className="py-2.5 px-4 text-right">Emergency Revert</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {records.map((rec) => (
                <tr key={`${rec.entityType}-${rec.entityId}`} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <StatusBadge label={ENTITY_LABELS[rec.entityType]} tone="purple" />
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-800">{rec.title}</div>
                    <div className="text-[11px] text-slate-500">{rec.subtitle}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{rec.archiveReason || '—'}</td>
                  <td className="py-3 px-3 text-slate-600">
                    <div>{rec.archivedByName || 'System'}</div>
                    <div className="text-[11px] text-slate-400">
                      {formatDateShort(rec.archivedAt)}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setTarget(rec)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restore
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SurfaceCard>

      <ConfirmDialog
        open={Boolean(target)}
        tone="primary"
        title={`Restore "${target?.title}"?`}
        message="Are you sure you want to revert this archival and bring this record back to active status?"
        confirmLabel="Yes, Restore Record"
        busy={restoring}
        onConfirm={handleConfirmRestore}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
};
