import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  FolderOpen,
  Plus,
} from 'lucide-react';
import { api } from '../../services/api';
import type { ClientDocument, StaffDashboardData, TaxFiling } from '../../types';
import { KpiCard } from '../../design-system/components/KpiCard';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Modal } from '../../design-system/components/Modal';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { formatDateShort, formatPeso } from '../../utils/format';

interface StaffDashboardProps {
  userName: string;
  onNavigateTab: (tabId: string) => void;
  onDataChanged?: () => void;
}

export const StaffDashboard: React.FC<StaffDashboardProps> = ({
  userName,
  onNavigateTab,
  onDataChanged,
}) => {
  const [data, setData] = useState<StaffDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<number>(0);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('2026-07-24');

  const [confirmAction, setConfirmAction] = useState<
    | { kind: 'filingStatus'; filing: TaxFiling; status: string }
    | { kind: 'docStatus'; doc: ClientDocument; status: string }
    | { kind: 'archiveDoc'; doc: ClientDocument }
    | null
  >(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getStaffDashboard(2026);
      setData(res);
      if (res.assignedClients.length && !selectedClientId) {
        setSelectedClientId(res.assignedClients[0].id);
      }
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
      if (confirmAction.kind === 'filingStatus') {
        await api.updateFilingStatus(confirmAction.filing.id, { status: confirmAction.status });
      } else if (confirmAction.kind === 'docStatus') {
        await api.updateDocumentStatus(confirmAction.doc.id, confirmAction.status);
      } else if (confirmAction.kind === 'archiveDoc') {
        await api.archiveItem({
          entityType: 'ClientDocument',
          entityId: confirmAction.doc.id,
          reason,
        });
      }
      setConfirmAction(null);
      await load();
      onDataChanged?.();
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId || !taskTitle.trim()) return;
    await api.createTask({
      clientId: selectedClientId,
      title: taskTitle.trim(),
      category: 'Document Request',
      priority: 'High',
      dueDate: taskDueDate,
    });
    setTaskTitle('');
    setTaskModalOpen(false);
    await load();
    onDataChanged?.();
  };

  if (loading || !data) {
    return <div className="h-64 rounded-xl bg-slate-200/70 animate-pulse" />;
  }

  return (
    <div className="space-y-5">
      {/* Staff Hero Banner */}
      <div className="dv-glass-hero rounded-xl px-6 py-5 text-white shadow-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Compliance Workbench — {userName}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-blue-100/90">
            Prepare BIR returns, verify uploaded client schedules, and resolve action-required items.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTaskModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#1c355e] text-xs font-bold shadow hover:bg-blue-50 transition"
        >
          <Plus className="w-4 h-4" />
          Request Client Document
        </button>
      </div>

      {/* 5 Staff KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <KpiCard
          variant="navy"
          icon={<Building2 className="w-7 h-7" />}
          value={data.assignedClientsCount}
          label="Assigned Clients"
          onClick={() => onNavigateTab('clients')}
        />
        <KpiCard
          variant="amber"
          icon={<Clock className="w-7 h-7" />}
          value={data.pendingFilingsCount}
          label="Filings to Prepare"
          onClick={() => onNavigateTab('submissions')}
        />
        <KpiCard
          variant="red"
          icon={<AlertTriangle className="w-7 h-7" />}
          value={data.actionRequiredCount}
          label="Action Required"
        />
        <KpiCard
          variant="lavender"
          icon={<ClipboardList className="w-7 h-7" />}
          value={data.openTasksCount}
          label="Open Client Tasks"
          onClick={() => onNavigateTab('tasks')}
        />
        <KpiCard
          variant="green"
          icon={<FolderOpen className="w-7 h-7" />}
          value={data.documentsToReviewCount}
          label="Docs Pending Review"
          onClick={() => onNavigateTab('documents')}
        />
      </div>

      {/* Work Queue & Assigned Clients */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SurfaceCard
          className="lg:col-span-8"
          title="BIR Filing Preparation Queue"
          subtitle="Move prepared returns to 'In Review' for Admin approval or flag missing client docs"
          icon={<FileCheck2 className="w-5 h-5" />}
          bodyClassName="p-0 overflow-x-auto"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-2.5 px-4">Client</th>
                <th className="py-2.5 px-3">BIR Form</th>
                <th className="py-2.5 px-3">Due Date</th>
                <th className="py-2.5 px-3">Tax Due</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {data.workQueueFilings.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-semibold text-slate-800">{f.companyName}</td>
                  <td className="py-3 px-3 text-slate-700">
                    {f.formCode} · {f.periodLabel}
                  </td>
                  <td className="py-3 px-3 text-slate-600">{formatDateShort(f.dueDate)}</td>
                  <td className="py-3 px-3 font-medium text-slate-700">
                    {formatPeso(f.taxDueAmount)}
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge label={f.status} />
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({ kind: 'filingStatus', filing: f, status: 'In Review' })
                      }
                      className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold"
                    >
                      Send for Approval
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          kind: 'filingStatus',
                          filing: f,
                          status: 'Action Required',
                        })
                      }
                      className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold"
                    >
                      Flag
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SurfaceCard>

        <SurfaceCard
          className="lg:col-span-4"
          title="Assigned Client Portfolio"
          icon={<Building2 className="w-5 h-5" />}
          bodyClassName="p-0"
        >
          <div className="divide-y divide-slate-100">
            {data.assignedClients.map((c) => (
              <div key={c.id} className="px-5 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-800 truncate">{c.companyName}</span>
                  <StatusBadge label={c.status} />
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  TIN: {c.tinNumber} · {c.taxClassification}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-slate-600">Compliance Rate</span>
                  <span className="font-bold text-[#1c355e]">{c.complianceRate}%</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${Math.min(100, c.complianceRate)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>

      {/* Document Verification Queue */}
      <SurfaceCard
        title="Client Document Review Queue"
        icon={<CheckCircle2 className="w-5 h-5" />}
        bodyClassName="p-0 overflow-x-auto"
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
              <th className="py-2.5 px-4">File Name</th>
              <th className="py-2.5 px-3">Client</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-4 text-right">Review Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {data.recentDocuments.map((doc) => (
              <tr key={doc.id} className="hover:bg-slate-50/60">
                <td className="py-3 px-4 font-semibold text-slate-800">{doc.fileName}</td>
                <td className="py-3 px-3 text-slate-600">{doc.companyName}</td>
                <td className="py-3 px-3 text-slate-600">{doc.category}</td>
                <td className="py-3 px-3">
                  <StatusBadge label={doc.status} />
                </td>
                <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ kind: 'docStatus', doc, status: 'Verified' })}
                    className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmAction({ kind: 'docStatus', doc, status: 'Needs Revision' })
                    }
                    className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold"
                  >
                    Request Revision
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ kind: 'archiveDoc', doc })}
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

      <Modal
        open={taskModalOpen}
        title="Send Client Requirement Request"
        subtitle="Creates a tracked item in the client's My Tasks & Requests widget."
        onClose={() => setTaskModalOpen(false)}
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Client</label>
            <select
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {data.assignedClients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Request Title
            </label>
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g., Submit Q3 Expanded Withholding Tax 2307 certificates"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
            <input
              type="date"
              required
              value={taskDueDate}
              onChange={(e) => setTaskDueDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1c355e] text-white text-xs font-semibold hover:bg-[#14294d]"
            >
              Create Request
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        tone={
          confirmAction?.kind === 'archiveDoc'
            ? 'danger'
            : confirmAction?.kind === 'filingStatus' && confirmAction.status === 'Action Required'
              ? 'warning'
              : 'primary'
        }
        title={
          confirmAction?.kind === 'archiveDoc'
            ? `Are you sure you want to archive "${confirmAction.doc.fileName}"?`
            : confirmAction?.kind === 'docStatus'
              ? `Mark "${confirmAction.doc.fileName}" as ${confirmAction.status}?`
              : confirmAction?.kind === 'filingStatus'
                ? `Update ${confirmAction.filing.formCode} to "${confirmAction.status}"?`
                : ''
        }
        message={
          confirmAction?.kind === 'archiveDoc'
            ? 'This document will be removed from the active vault.'
            : confirmAction?.kind === 'docStatus'
              ? 'Please double-check the document status before updating it for the client.'
              : 'Confirm that you want to move this BIR filing to the next workflow stage.'
        }
        safetyNote={
          confirmAction?.kind === 'archiveDoc'
            ? 'This document is safely archived and can be restored anytime by Admin or SuperAdmin in the Archive & Recovery Center.'
            : undefined
        }
        confirmLabel={
          confirmAction?.kind === 'archiveDoc' ? 'Yes, Archive Document' : 'Yes, Confirm Update'
        }
        requireDoubleCheck={confirmAction?.kind === 'archiveDoc'}
        showReasonInput={confirmAction?.kind === 'archiveDoc'}
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
};
