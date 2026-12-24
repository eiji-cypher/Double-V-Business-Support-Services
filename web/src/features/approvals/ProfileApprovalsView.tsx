import React, { useEffect, useState } from 'react';
import { CheckCircle2, UserCheck, XCircle } from 'lucide-react';
import { api } from '../../services/api';
import type { ProfileChangeRequest } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { formatDateShort } from '../../utils/format';

interface ProfileApprovalsViewProps {
  onDataChanged?: () => void;
}

const FIELD_LABELS: Record<string, string> = {
  fullName: 'Full Name',
  phone: 'Phone Number',
  department: 'Department',
  companyName: 'Company Name',
  rdoCode: 'BIR RDO Code',
  industry: 'Industry',
  businessAddress: 'Business Address',
  contactPerson: 'Contact Person',
  contactPhone: 'Contact Phone',
};

export const ProfileApprovalsView: React.FC<ProfileApprovalsViewProps> = ({ onDataChanged }) => {
  const [requests, setRequests] = useState<ProfileChangeRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [pendingAction, setPendingAction] = useState<{
    req: ProfileChangeRequest;
    approve: boolean;
  } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await api.getProfileChangeRequests(
        statusFilter === 'ALL' ? undefined : statusFilter,
      );
      setRequests(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleConfirmReview = async (notes?: string) => {
    if (!pendingAction) return;
    setBusy(true);
    try {
      await api.reviewProfileChangeRequest(pendingAction.req.id, {
        approve: pendingAction.approve,
        reviewNotes: notes,
      });
      setPendingAction(null);
      await load();
      onDataChanged?.();
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-xl bg-slate-200/70 animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      <SurfaceCard
        title="Client & Staff Profile Change Approvals"
        subtitle="Review edits submitted by Clients and Staff before updating live records"
        icon={<UserCheck className="w-5 h-5" />}
        headerRight={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
          >
            <option value="ALL">All Requests</option>
            <option value="Pending">Pending Only</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        }
        bodyClassName="p-0"
      >
        {requests.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No profile change requests found for this filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((req) => {
              const changedKeys = Object.keys(req.proposedValues).filter(
                (k) => (req.currentValues[k] || '') !== (req.proposedValues[k] || ''),
              );
              const keysToShow = changedKeys.length > 0 ? changedKeys : Object.keys(req.proposedValues);

              return (
                <div key={req.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900">
                          {req.requesterName}
                        </span>
                        <StatusBadge label={req.requesterRole} />
                        <StatusBadge
                          label={req.status}
                          tone={
                            req.status === 'Approved'
                              ? 'green'
                              : req.status === 'Rejected'
                                ? 'red'
                                : 'amber'
                          }
                        />
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {req.requesterEmail}
                        {req.companyName ? ` · ${req.companyName}` : ''} · Submitted{' '}
                        {formatDateShort(req.createdAt)}
                      </div>
                    </div>

                    {req.status === 'Pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPendingAction({ req, approve: true })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingAction({ req, approve: false })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Side-by-side Before vs Proposed values */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {keysToShow.map((key) => (
                      <div
                        key={key}
                        className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
                      >
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          {FIELD_LABELS[key] || key}
                        </div>
                        <div className="mt-1 flex flex-col gap-0.5">
                          <span className="text-[11px] text-slate-500">
                            Current: <span className="line-through">{req.currentValues[key] || '—'}</span>
                          </span>
                          <span className="font-semibold text-[#1c355e]">
                            Proposed: {req.proposedValues[key] || '—'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {req.reviewerName && (
                    <div className="text-[11px] text-slate-500">
                      Reviewed by <strong>{req.reviewerName}</strong> on{' '}
                      {formatDateShort(req.reviewedAt)}
                      {req.reviewNotes ? ` — "${req.reviewNotes}"` : ''}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SurfaceCard>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        tone={pendingAction?.approve ? 'primary' : 'danger'}
        title={
          pendingAction?.approve
            ? `Approve profile edits for ${pendingAction.req.requesterName}?`
            : `Reject profile edits for ${pendingAction?.req.requesterName}?`
        }
        message={
          pendingAction?.approve
            ? 'Approving will immediately update their live account/client records and notify them.'
            : 'Rejecting will keep their existing details unchanged and notify them of the decision.'
        }
        confirmLabel={pendingAction?.approve ? 'Yes, Approve & Apply' : 'Yes, Reject Request'}
        showReasonInput
        reasonLabel="Review Notes (optional — sent to requester)"
        reasonPlaceholder={
          pendingAction?.approve
            ? 'e.g., Verified against BIR COR'
            : 'e.g., Please attach updated BIR Form 2303 before changing RDO'
        }
        requireDoubleCheck={!pendingAction?.approve}
        busy={busy}
        onConfirm={handleConfirmReview}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
};
