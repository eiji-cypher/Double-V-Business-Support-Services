import React, { useCallback, useEffect, useState } from 'react';
import { Archive, Plus } from 'lucide-react';
import { api } from '../../services/api';
import type { AdminDashboardData, TaxFormType } from '../../types';
import { KpiCard } from '../../design-system/components/KpiCard';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Modal } from '../../design-system/components/Modal';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { Button } from '../../design-system/components/Button';
import { FormField, inputBaseClass } from '../../design-system/components/FormField';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import {
  formatComplianceRate,
  formatDateShort,
  formatPeso,
  getCurrentFiscalYear,
} from '../../utils/format';

interface AdminDashboardProps {
  userName: string;
  searchQuery: string;
  onNavigateTab: (tab: string) => void;
  onDataChanged?: () => void;
}

type AdminConfirmAction =
  | { kind: 'approveFiling'; filingId: number; label: string }
  | { kind: 'assignStaff'; clientId: number; companyName: string; staffId: number | null; staffName: string }
  | { kind: 'archiveClient'; clientId: number; companyName: string }
  | { kind: 'archiveFiling'; filingId: number; label: string }
  | null;

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  userName,
  searchQuery,
  onNavigateTab,
  onDataChanged,
}) => {
  const { notify } = useToast();
  const currentYear = getCurrentFiscalYear();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [forms, setForms] = useState<TaxFormType[]>([]);
  const [pendingProfileCount, setPendingProfileCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newFilingOpen, setNewFilingOpen] = useState(false);
  const [clientId, setClientId] = useState(0);
  const [formTypeId, setFormTypeId] = useState(0);
  const [periodLabel, setPeriodLabel] = useState(`Q3 ${currentYear}`);
  const [dueDate, setDueDate] = useState(`${currentYear}-10-25`);
  const [taxDueAmount, setTaxDueAmount] = useState('0');
  const [scheduling, setScheduling] = useState(false);

  const [confirmAction, setConfirmAction] = useState<AdminConfirmAction>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dash, formList, pendingReqs] = await Promise.all([
        api.getAdminDashboard(currentYear),
        api.getTaxForms(),
        api.getProfileChangeRequests('Pending').catch(() => []),
      ]);
      setData(dash);
      setForms(formList);
      setPendingProfileCount(pendingReqs.length);
      if (dash.clients.length) setClientId((p) => p || dash.clients[0].id);
      if (formList.length) setFormTypeId((p) => p || formList[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin operations overview.');
    } finally {
      setLoading(false);
    }
  }, [currentYear]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirm = async (reason?: string) => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.kind === 'approveFiling') {
        const refCode = `EFPS-${currentYear}-${String(confirmAction.filingId).padStart(4, '0')}`;
        await api.updateFilingStatus(confirmAction.filingId, {
          status: 'Filed',
          referenceNumber: refCode,
          remarks: reason || 'Approved and filed by Admin Operations.',
        });
        notify(`Filing approved and marked Filed (${refCode}).`, 'success');
      } else if (confirmAction.kind === 'assignStaff') {
        await api.assignStaff(confirmAction.clientId, confirmAction.staffId);
        notify(`Assigned ${confirmAction.staffName} to ${confirmAction.companyName}.`, 'success');
      } else if (confirmAction.kind === 'archiveClient') {
        await api.archiveItem({
          entityType: 'Client',
          entityId: confirmAction.clientId,
          reason: reason || 'Archived from Admin Operations',
        });
        notify(`Archived ${confirmAction.companyName}.`, 'success');
      } else if (confirmAction.kind === 'archiveFiling') {
        await api.archiveItem({
          entityType: 'TaxFiling',
          entityId: confirmAction.filingId,
          reason: reason || 'Archived from Admin approval queue',
        });
        notify('Filing moved to archive.', 'success');
      }
      setConfirmAction(null);
      await load();
      onDataChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Operation failed.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleScheduleFiling = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId || !formTypeId) return;
    setScheduling(true);
    try {
      await api.createFiling({
        clientId,
        taxFormTypeId: formTypeId,
        fiscalYear: currentYear,
        periodLabel: periodLabel.trim(),
        dueDate,
        taxDueAmount: Math.max(0, Number(taxDueAmount) || 0),
        status: 'Upcoming',
      });
      setNewFilingOpen(false);
      await load();
      onDataChanged?.();
      notify('New BIR filing scheduled.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to schedule filing.', 'error');
    } finally {
      setScheduling(false);
    }
  };

  if (loading && !data) return <LoadingState label="Loading admin operations…" />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const q = searchQuery.trim().toLowerCase();
  const clients = q
    ? data.clients.filter((c) =>
        `${c.companyName} ${c.tinNumber} ${c.rdoCode} ${c.assignedStaffName ?? ''}`.toLowerCase().includes(q),
      )
    : data.clients;
  const approvalQueue = q
    ? data.approvalQueue.filter((f) =>
        `${f.companyName} ${f.formCode} ${f.formName} ${f.periodLabel} ${f.status}`.toLowerCase().includes(q),
      )
    : data.approvalQueue;
  const escalatedTasks = q
    ? data.escalatedTasks.filter((t) =>
        `${t.title} ${t.companyName} ${t.priority}`.toLowerCase().includes(q),
      )
    : data.escalatedTasks;

  return (
    <div className="space-y-6">
      {/* Contextual Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-medium tracking-tight text-ink-primary">
            Operations overview
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Managed by {userName} · oversee client compliance, staff assignments, and BIR filing approvals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => onNavigateTab('profile-approvals')}>
            Profile approvals
            {pendingProfileCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded bg-status-warningBg text-status-warning text-xs font-mono dv-num">
                {pendingProfileCount}
              </span>
            )}
          </Button>
          <Button variant="primary" onClick={() => setNewFilingOpen(true)}>
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            Schedule BIR filing
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <KpiCard
          tone="accent"
          value={formatComplianceRate(data.averageComplianceRate)}
          label="Average compliance"
          sublabel={`${data.totalClients} active clients`}
          onClick={() => onNavigateTab('clients')}
        />
        <KpiCard
          tone="positive"
          value={data.totalFiledReturns}
          label="Filed returns"
          sublabel={`FY ${currentYear} firm YTD`}
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          tone="warning"
          value={data.pendingFilings}
          label="Pending & in review"
          sublabel="Awaiting filing"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          tone={data.actionRequiredFilings > 0 ? 'danger' : 'neutral'}
          value={data.actionRequiredFilings}
          label="Action required"
          sublabel="Overdue or flagged"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          tone="neutral"
          value={data.openClientRequests}
          label="Open client requests"
          sublabel="Pending completion"
          onClick={() => onNavigateTab('tasks')}
        />
      </div>

      {/* Pending Profile Change Alert */}
      {pendingProfileCount > 0 && (
        <div className="rounded-xl border border-status-warning/25 bg-status-warningBg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-ink-primary">
            <span className="font-medium dv-num">{pendingProfileCount}</span> profile change{' '}
            {pendingProfileCount === 1 ? 'request is' : 'requests are'} awaiting administrator approval.
          </div>
          <Button size="sm" variant="secondary" onClick={() => onNavigateTab('profile-approvals')}>
            Review queue
          </Button>
        </div>
      )}

      {/* Client Compliance Directory & Staff Assignments */}
      <SurfaceCard
        title="Client compliance directory"
        subtitle="Assign compliance officers or archive inactive client organizations."
        bodyClassName="p-0"
      >
        {clients.length === 0 ? (
          <EmptyState title="No matching client organizations" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                  <th className="py-3 px-5 font-medium">Company</th>
                  <th className="py-3 px-4 font-medium">TIN & RDO</th>
                  <th className="py-3 px-4 font-medium text-right">Compliance</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Assigned officer</th>
                  <th className="py-3 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-sm">
                {clients.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-raised/60 transition-colors">
                    <td className="py-3 px-5">
                      <div className="font-medium text-ink-primary">{c.companyName}</div>
                      <div className="text-xs text-ink-muted">{c.industry || 'Corporate'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-ink-primary dv-num">
                        {c.tinNumber}
                      </div>
                      <div className="text-xs text-ink-muted">{c.rdoCode}</div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="font-mono text-sm font-medium text-ink-primary dv-num">
                        {formatComplianceRate(c.complianceRate)}
                      </div>
                      <div className="text-xs text-ink-muted dv-num">
                        {c.filedCount} filed · {c.actionRequiredCount} flagged
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge label={c.status} />
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Assigned officer for ${c.companyName}`}
                        value={c.assignedStaffId ?? ''}
                        onChange={(e) => {
                          const nextId = e.target.value ? Number(e.target.value) : null;
                          const staffName =
                            data.staffMembers.find((s) => s.id === nextId)?.fullName ??
                            'Unassigned';
                          setConfirmAction({
                            kind: 'assignStaff',
                            clientId: c.id,
                            companyName: c.companyName,
                            staffId: nextId,
                            staffName,
                          });
                        }}
                        className="h-8 rounded-lg border border-surface-border bg-surface-card px-2.5 text-xs text-ink-primary"
                      >
                        <option value="">Unassigned</option>
                        {data.staffMembers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.fullName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setConfirmAction({
                            kind: 'archiveClient',
                            clientId: c.id,
                            companyName: c.companyName,
                          })
                        }
                      >
                        <Archive className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Archive
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      {/* BIR Filing Approval Queue */}
      <SurfaceCard
        title="BIR filing approval queue"
        subtitle="Review prepared returns and authorize final eFPS or eBIRForms submission."
        bodyClassName="p-0"
      >
        {approvalQueue.length === 0 ? (
          <EmptyState title="No filings awaiting approval" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                  <th className="py-3 px-5 font-medium">Client</th>
                  <th className="py-3 px-4 font-medium">Return & period</th>
                  <th className="py-3 px-4 font-medium">Due date</th>
                  <th className="py-3 px-4 font-medium text-right">Tax due</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-sm">
                {approvalQueue.map((f) => (
                  <tr key={f.id} className="hover:bg-surface-raised/60 transition-colors">
                    <td className="py-3 px-5 font-medium text-ink-primary">{f.companyName}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-xs font-medium text-brand-navy mr-1.5">
                        {f.formCode}
                      </span>
                      <span className="text-ink-primary">{f.formName}</span>
                      <span className="text-ink-muted ml-1.5">· {f.periodLabel}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-ink-secondary dv-num whitespace-nowrap">
                      {formatDateShort(f.dueDate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-ink-primary dv-num whitespace-nowrap">
                      {formatPeso(f.taxDueAmount)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge label={f.status} />
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap space-x-1.5">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() =>
                          setConfirmAction({
                            kind: 'approveFiling',
                            filingId: f.id,
                            label: `${f.companyName} — ${f.formCode} (${f.periodLabel})`,
                          })
                        }
                      >
                        Approve & file
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setConfirmAction({
                            kind: 'archiveFiling',
                            filingId: f.id,
                            label: `${f.companyName} — ${f.formCode} (${f.periodLabel})`,
                          })
                        }
                      >
                        Archive
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      {/* Open Tasks & Escalations (previously fetched & unused) */}
      <SurfaceCard
        title="Open tasks & escalations"
        headerRight={
          <button
            type="button"
            onClick={() => onNavigateTab('tasks')}
            className="text-xs font-medium text-brand-navy hover:underline"
          >
            View all tasks
          </button>
        }
        bodyClassName="p-0"
      >
        {escalatedTasks.length === 0 ? (
          <EmptyState title="No open escalations" />
        ) : (
          <ul className="divide-y divide-surface-border">
            {escalatedTasks.slice(0, 5).map((t) => (
              <li
                key={t.id}
                className="px-5 py-3 flex items-center justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-medium text-ink-primary truncate">{t.title}</div>
                  <div className="text-xs text-ink-muted">
                    {t.companyName} · {t.category} · Due {formatDateShort(t.dueDate)}
                  </div>
                </div>
                <StatusBadge label={t.priority} />
              </li>
            ))}
          </ul>
        )}
      </SurfaceCard>

      {/* Schedule Filing Modal */}
      <Modal
        open={newFilingOpen}
        title="Schedule BIR tax filing"
        subtitle="Add a new statutory return to a client's compliance calendar."
        onClose={() => setNewFilingOpen(false)}
      >
        <form onSubmit={handleScheduleFiling} className="space-y-4">
          <FormField label="Client organization" required>
            {(id) => (
              <select
                id={id}
                value={clientId}
                onChange={(e) => setClientId(Number(e.target.value))}
                className={inputBaseClass}
              >
                {data.clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField label="BIR form type" required>
            {(id) => (
              <select
                id={id}
                value={formTypeId}
                onChange={(e) => setFormTypeId(Number(e.target.value))}
                className={inputBaseClass}
              >
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.formCode} — {f.formName} ({f.frequency})
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label="Period label" required>
              {(id) => (
                <input
                  id={id}
                  required
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>

            <FormField label="Statutory due date" required>
              {(id) => (
                <input
                  id={id}
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
          </div>

          <FormField label="Estimated tax due (PHP)">
            {(id) => (
              <input
                id={id}
                type="number"
                min="0"
                step="0.01"
                value={taxDueAmount}
                onChange={(e) => setTaxDueAmount(e.target.value)}
                className={`${inputBaseClass} font-mono dv-num`}
              />
            )}
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setNewFilingOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={scheduling}>
              {scheduling ? 'Scheduling…' : 'Schedule filing'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.kind === 'approveFiling'
            ? 'Approve & mark BIR return filed'
            : confirmAction?.kind === 'assignStaff'
              ? 'Reassign compliance officer'
              : confirmAction?.kind === 'archiveClient'
                ? 'Archive client organization'
                : 'Archive BIR tax filing'
        }
        description={
          confirmAction?.kind === 'approveFiling'
            ? `Authorize and mark ${confirmAction.label} as Filed? An eFPS reference number will be recorded.`
            : confirmAction?.kind === 'assignStaff'
              ? `Assign ${confirmAction.staffName} as compliance officer for ${confirmAction.companyName}?`
              : confirmAction?.kind === 'archiveClient'
                ? `Move ${confirmAction.companyName} to the Archive & Recovery center? It can be restored later.`
                : `Move ${confirmAction?.label ?? ''} to the Archive & Recovery center?`
        }
        confirmLabel={
          confirmAction?.kind === 'approveFiling'
            ? 'Approve & mark filed'
            : confirmAction?.kind === 'assignStaff'
              ? 'Confirm assignment'
              : 'Archive record'
        }
        variant={
          confirmAction?.kind === 'archiveClient' || confirmAction?.kind === 'archiveFiling'
            ? 'danger'
            : 'primary'
        }
        requireReason={
          confirmAction?.kind === 'archiveClient' || confirmAction?.kind === 'archiveFiling'
        }
        busy={confirmBusy}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
};
