import React, { useCallback, useEffect, useState } from 'react';
import { Mail, Phone, Building2 } from 'lucide-react';
import { api } from '../../services/api';
import type { AuditLog, TaxFormType } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { formatDateShort } from '../../utils/format';

export const TaxFormsView: React.FC<{ searchQuery: string }> = ({ searchQuery }) => {
  const [forms, setForms] = useState<TaxFormType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setForms(await api.getTaxForms());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load BIR form catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !forms.length) return <LoadingState label="Loading BIR form catalog…" />;
  if (error && !forms.length) return <ErrorState message={error} onRetry={load} />;

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? forms.filter((f) =>
        `${f.formCode} ${f.formName} ${f.frequency} ${f.description ?? ''}`.toLowerCase().includes(q),
      )
    : forms;

  return (
    <SurfaceCard
      title="BIR tax form catalog"
      subtitle="Master statutory return definitions and standard due-day rules used across client calendars."
      bodyClassName="p-0"
    >
      {filtered.length === 0 ? (
        <EmptyState title="No matching BIR forms" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                <th className="py-3 px-5 font-medium">Form code</th>
                <th className="py-3 px-4 font-medium">Return name</th>
                <th className="py-3 px-4 font-medium">Frequency</th>
                <th className="py-3 px-4 font-medium">Standard due day</th>
                <th className="py-3 px-4 font-medium">Description</th>
                <th className="py-3 px-5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border text-sm">
              {filtered.map((f) => (
                <tr key={f.id} className="hover:bg-surface-raised/60 transition-colors">
                  <td className="py-3 px-5 font-mono text-xs font-medium text-brand-navy whitespace-nowrap">
                    {f.formCode}
                  </td>
                  <td className="py-3 px-4 font-medium text-ink-primary">{f.formName}</td>
                  <td className="py-3 px-4 text-ink-secondary">{f.frequency}</td>
                  <td className="py-3 px-4 font-mono text-xs text-ink-secondary dv-num whitespace-nowrap">
                    Day {f.defaultDueDay}
                  </td>
                  <td className="py-3 px-4 text-xs text-ink-muted max-w-md">
                    {f.description || '—'}
                  </td>
                  <td className="py-3 px-5">
                    <StatusBadge label={f.isActive ? 'Active' : 'Inactive'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SurfaceCard>
  );
};

export const AuditLogsView: React.FC<{ searchQuery: string }> = ({ searchQuery }) => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLogs(await api.getAuditLogs(100));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load security audit logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !logs.length) return <LoadingState label="Loading security audit trail…" />;
  if (error && !logs.length) return <ErrorState message={error} onRetry={load} />;

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? logs.filter((l) =>
        `${l.action} ${l.userEmail ?? ''} ${l.userRole ?? ''} ${l.entityName} ${l.details ?? ''}`
          .toLowerCase()
          .includes(q),
      )
    : logs;

  return (
    <SurfaceCard
      title="Security audit trail"
      subtitle="Chronological record of authentication events, approvals, profile edits, and archival actions."
      bodyClassName="p-0"
    >
      {filtered.length === 0 ? (
        <EmptyState title="No audit entries found" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                <th className="py-3 px-5 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">Actor</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Record</th>
                <th className="py-3 px-5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border text-sm">
              {filtered.map((l) => (
                <tr key={l.id} className="hover:bg-surface-raised/60 transition-colors">
                  <td className="py-3 px-5 font-mono text-xs text-ink-muted dv-num whitespace-nowrap">
                    {formatDateShort(l.createdAt)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-xs font-mono text-ink-primary">{l.userEmail || 'System'}</div>
                    <div className="text-[11px] text-ink-muted">{l.userRole || 'System'}</div>
                  </td>
                  <td className="py-3 px-4 font-medium text-ink-primary whitespace-nowrap">
                    {l.action}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-ink-secondary whitespace-nowrap">
                    {l.entityName}
                    {l.entityId ? ` #${l.entityId}` : ''}
                  </td>
                  <td className="py-3 px-5 text-xs text-ink-secondary">{l.details || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SurfaceCard>
  );
};

export const SupportView: React.FC = () => (
  <SurfaceCard
    title="Tax advisory desk"
    subtitle="Direct channels to your Double V Business Support Services compliance team."
  >
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="rounded-xl border border-surface-border bg-surface-raised/50 p-4 space-y-2">
        <Mail className="w-4 h-4 text-brand-navy" strokeWidth={1.5} />
        <div className="text-sm font-medium text-ink-primary">Advisory email</div>
        <div className="text-xs font-mono text-ink-secondary">compliance@doublev.ph</div>
        <p className="text-xs text-ink-muted">
          For BIR assessment inquiries, reconciliation files, and filing clarifications.
        </p>
      </div>
      <div className="rounded-xl border border-surface-border bg-surface-raised/50 p-4 space-y-2">
        <Phone className="w-4 h-4 text-brand-navy" strokeWidth={1.5} />
        <div className="text-sm font-medium text-ink-primary">Operations hotline</div>
        <div className="text-xs font-mono text-ink-secondary dv-num">+63 (02) 8845-2190</div>
        <p className="text-xs text-ink-muted">
          Monday to Friday, 8:30 AM to 5:30 PM Philippine Standard Time.
        </p>
      </div>
      <div className="rounded-xl border border-surface-border bg-surface-raised/50 p-4 space-y-2">
        <Building2 className="w-4 h-4 text-brand-navy" strokeWidth={1.5} />
        <div className="text-sm font-medium text-ink-primary">Office address</div>
        <div className="text-xs text-ink-secondary">Bonifacio Global City, Taguig</div>
        <p className="text-xs text-ink-muted">
          Schedule document drop-offs and physical BIR certification pickups with your officer.
        </p>
      </div>
    </div>
  </SurfaceCard>
);

