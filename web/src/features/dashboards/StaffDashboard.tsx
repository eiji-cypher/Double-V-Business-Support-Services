import React, { useCallback, useEffect, useState } from 'react';
import { Archive, Plus } from 'lucide-react';
import { api } from '../../services/api';
import type { StaffDashboardData } from '../../types';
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
  formatFileSize,
  formatPeso,
  getCurrentFiscalYear,
} from '../../utils/format';

interface StaffDashboardProps {
  userName: string;
  searchQuery: string;
  onNavigateTab: (tab: string) => void;
  onDataChanged?: () => void;
}

type StaffConfirmAction =
  | { kind: 'filingStatus'; filingId: number; label: string; nextStatus: string }
  | { kind: 'docStatus'; docId: number; fileName: string; nextStatus: string }
  | { kind: 'archiveDoc'; docId: number; fileName: string }
  | null;

export const StaffDashboard: React.FC<StaffDashboardProps> = ({
  userName,
  searchQuery,
  onNavigateTab,
  onDataChanged,
}) => {
  const { notify } = useToast();
  const [data, setData] = useState<StaffDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const [selectedClientId, setSelectedClientId] = useState<number>(0);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState('High');
  const [taskDueDate, setTaskDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [creatingTask, setCreatingTask] = useState(false);

  const [confirmAction, setConfirmAction] = useState<StaffConfirmAction>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getStaffDashboard(getCurrentFiscalYear());
      setData(res);
      if (res.assignedClients.length > 0) {
        setSelectedClientId((prev) => prev || res.assignedClients[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff workbench.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirm = async (reason?: string) => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.kind === 'filingStatus') {
        await api.updateFilingStatus(confirmAction.filingId, {
          status: confirmAction.nextStatus,
          remarks: reason || `Updated to ${confirmAction.nextStatus} by compliance officer.`,
        });
        notify(`Filing moved to ${confirmAction.nextStatus}.`, 'success');
      } else if (confirmAction.kind === 'docStatus') {
        await api.updateDocumentStatus(confirmAction.docId, confirmAction.nextStatus);
        notify(`Document marked as ${confirmAction.nextStatus}.`, 'success');
      } else if (confirmAction.kind === 'archiveDoc') {
        await api.archiveItem({
          entityType: 'ClientDocument',
          entityId: confirmAction.docId,
          reason: reason || 'Archived by compliance officer',
        });
        notify(`Archived ${confirmAction.fileName}.`, 'success');
      }
      setConfirmAction(null);
      await load();
      onDataChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId || !taskTitle.trim()) return;
    setCreatingTask(true);
    try {
      await api.createTask({
        clientId: selectedClientId,
        title: taskTitle.trim(),
        category: 'Document Request',
        priority: taskPriority,
        dueDate: taskDueDate,
      });
      setTaskTitle('');
      setTaskModalOpen(false);
      await load();
      onDataChanged?.();
      notify('Client request created.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create request.', 'error');
    } finally {
      setCreatingTask(false);
    }
  };

  if (loading && !data) return <LoadingState label="Loading compliance officer workbench…" />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const q = searchQuery.trim().toLowerCase();
  const filings = q
    ? data.workQueueFilings.filter((f) =>
        `${f.companyName} ${f.formCode} ${f.formName} ${f.periodLabel} ${f.status}`.toLowerCase().includes(q),
      )
    : data.workQueueFilings;
  const clients = q
    ? data.assignedClients.filter((c) =>
        `${c.companyName} ${c.tinNumber} ${c.rdoCode}`.toLowerCase().includes(q),
      )
    : data.assignedClients;
  const documents = q
    ? data.recentDocuments.filter((d) =>
        `${d.fileName} ${d.companyName} ${d.category} ${d.status}`.toLowerCase().includes(q),
      )
    : data.recentDocuments;
  const tasks = q
    ? data.activeTasks.filter((t) =>
        `${t.title} ${t.companyName} ${t.category}`.toLowerCase().includes(q),
      )
    : data.activeTasks;

  return (
    <div className="space-y-6">
      {/* Contextual Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-medium tracking-tight text-ink-primary">
            Compliance workbench
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Assigned portfolio for {userName} · prepare BIR returns and verify client schedules.
          </p>
        </div>
        <Button variant="primary" onClick={() => setTaskModalOpen(true)}>
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          New client request
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <KpiCard
          tone="accent"
          value={data.assignedClientsCount}
          label="Assigned clients"
          sublabel="Active accounts"
          onClick={() => onNavigateTab('clients')}
        />
        <KpiCard
          tone="warning"
          value={data.pendingFilingsCount}
          label="Filings in queue"
          sublabel="Upcoming & in review"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          tone={data.actionRequiredCount > 0 ? 'danger' : 'neutral'}
          value={data.actionRequiredCount}
          label="Action required"
          sublabel="Needs client follow-up"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          tone="positive"
          value={data.documentsToReviewCount}
          label="Documents to verify"
          sublabel="Awaiting review"
          onClick={() => onNavigateTab('documents')}
        />
        <KpiCard
          tone="neutral"
          value={data.openTasksCount}
          label="Open tasks"
          sublabel="Across assigned clients"
          onClick={() => onNavigateTab('tasks')}
        />
      </div>

      {/* BIR Filing Preparation Queue */}
      <SurfaceCard
        title="BIR filing preparation queue"
        subtitle="Prepare returns and submit them for Admin final approval."
        headerRight={
          <button
            type="button"
            onClick={() => onNavigateTab('submissions')}
            className="text-xs font-medium text-brand-navy hover:underline"
          >
            View all filings
          </button>
        }
        bodyClassName="p-0"
      >
        {filings.length === 0 ? (
          <EmptyState
            title="No filings in queue"
            description="All assigned client returns are up to date."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                  <th className="py-3 px-5 font-medium">Client</th>
                  <th className="py-3 px-4 font-medium">BIR form & period</th>
                  <th className="py-3 px-4 font-medium">Due date</th>
                  <th className="py-3 px-4 font-medium text-right">Tax due</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-sm">
                {filings.map((f) => (
                  <tr key={f.id} className="hover:bg-surface-raised/60 transition-colors">
                    <td className="py-3 px-5 font-medium text-ink-primary">{f.companyName}</td>
                    <td className="py-3 px-4">
                      <div className="text-ink-primary">
                        <span className="font-mono text-xs font-medium text-brand-navy mr-1.5">
                          {f.formCode}
                        </span>
                        {f.formName}
                      </div>
                      <div className="text-xs text-ink-muted">{f.periodLabel}</div>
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
                      {f.status !== 'In Review' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setConfirmAction({
                              kind: 'filingStatus',
                              filingId: f.id,
                              label: `${f.companyName} — ${f.formCode} (${f.periodLabel})`,
                              nextStatus: 'In Review',
                            })
                          }
                        >
                          Submit for review
                        </Button>
                      )}
                      {f.status !== 'Action Required' && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            setConfirmAction({
                              kind: 'filingStatus',
                              filingId: f.id,
                              label: `${f.companyName} — ${f.formCode} (${f.periodLabel})`,
                              nextStatus: 'Action Required',
                            })
                          }
                        >
                          Flag issue
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      {/* Assigned Portfolio + Documents + Active Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SurfaceCard
          className="lg:col-span-6"
          title="Assigned client portfolio"
          bodyClassName="p-0"
        >
          {clients.length === 0 ? (
            <EmptyState title="No assigned clients" />
          ) : (
            <ul className="divide-y divide-surface-border">
              {clients.map((c) => (
                <li
                  key={c.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink-primary truncate">
                      {c.companyName}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      <span className="font-mono dv-num">{c.tinNumber}</span> · RDO {c.rdoCode}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-mono font-medium text-ink-primary dv-num">
                      {formatComplianceRate(c.complianceRate)}
                    </div>
                    <div className="text-xs text-ink-muted dv-num">
                      {c.openRequestsCount} open
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>

        <SurfaceCard
          className="lg:col-span-6"
          title="Client documents to review"
          bodyClassName="p-0"
        >
          {documents.length === 0 ? (
            <EmptyState title="No documents uploaded" />
          ) : (
            <ul className="divide-y divide-surface-border">
              {documents.slice(0, 6).map((doc) => (
                <li
                  key={doc.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink-primary truncate">
                      {doc.fileName}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {doc.companyName} · {doc.category} ·{' '}
                      <span className="font-mono dv-num">{formatFileSize(doc.fileSizeBytes)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {doc.status === 'Submitted' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setConfirmAction({
                            kind: 'docStatus',
                            docId: doc.id,
                            fileName: doc.fileName,
                            nextStatus: 'Verified',
                          })
                        }
                      >
                        Verify
                      </Button>
                    ) : (
                      <StatusBadge label={doc.status} />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          kind: 'archiveDoc',
                          docId: doc.id,
                          fileName: doc.fileName,
                        })
                      }
                      aria-label={`Archive ${doc.fileName}`}
                      title="Archive document"
                      className="p-1.5 rounded-lg text-ink-muted hover:text-status-danger hover:bg-status-dangerBg transition-colors"
                    >
                      <Archive className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      </div>

      {/* Active Tasks Row (previously fetched & unused) */}
      <SurfaceCard
        title="Open client requests"
        headerRight={
          <button
            type="button"
            onClick={() => onNavigateTab('tasks')}
            className="text-xs font-medium text-brand-navy hover:underline"
          >
            Manage all tasks
          </button>
        }
        bodyClassName="p-0"
      >
        {tasks.filter((t) => !t.isCompleted).length === 0 ? (
          <EmptyState title="No open client requests" />
        ) : (
          <ul className="divide-y divide-surface-border">
            {tasks
              .filter((t) => !t.isCompleted)
              .slice(0, 5)
              .map((t) => (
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

      {/* Create Request Modal */}
      <Modal
        open={taskModalOpen}
        title="Create client compliance request"
        subtitle="Request supporting documents or confirmation from an assigned client."
        onClose={() => setTaskModalOpen(false)}
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <FormField label="Client organization" required>
            {(id) => (
              <select
                id={id}
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(Number(e.target.value))}
                className={inputBaseClass}
              >
                {data.assignedClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField label="Request title" required>
            {(id) => (
              <input
                id={id}
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g., Submit Q3 BIR Form 2307 certificates"
                className={inputBaseClass}
              />
            )}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label="Priority" required>
              {(id) => (
                <select
                  id={id}
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              )}
            </FormField>

            <FormField label="Due date" required>
              {(id) => (
                <input
                  id={id}
                  type="date"
                  required
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setTaskModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={creatingTask}>
              {creatingTask ? 'Sending…' : 'Send request'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.kind === 'archiveDoc'
            ? 'Archive client document'
            : confirmAction?.kind === 'docStatus'
              ? 'Verify client document'
              : `Move filing to ${confirmAction?.nextStatus ?? ''}`
        }
        description={
          confirmAction?.kind === 'archiveDoc'
            ? `Move "${confirmAction.fileName}" to the Archive & Recovery center? An Admin can restore it later.`
            : confirmAction?.kind === 'docStatus'
              ? `Mark "${confirmAction.fileName}" as ${confirmAction.nextStatus}?`
              : `Update ${confirmAction?.label ?? ''} to "${confirmAction?.nextStatus ?? ''}"?`
        }
        confirmLabel={
          confirmAction?.kind === 'archiveDoc'
            ? 'Archive document'
            : confirmAction?.kind === 'docStatus'
              ? 'Confirm verification'
              : 'Update status'
        }
        variant={
          confirmAction?.kind === 'archiveDoc' ||
          (confirmAction?.kind === 'filingStatus' &&
            confirmAction.nextStatus === 'Action Required')
            ? 'danger'
            : 'primary'
        }
        requireReason={
          confirmAction?.kind === 'archiveDoc' ||
          (confirmAction?.kind === 'filingStatus' &&
            confirmAction.nextStatus === 'Action Required')
        }
        busy={confirmBusy}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
};
