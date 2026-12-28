import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api';
import type { ProfileChangeRequest } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { Button } from '../../design-system/components/Button';
import { ProfileDiffGrid } from '../../design-system/components/ProfileDiffGrid';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import { formatDateShort } from '../../utils/format';

interface ProfileApprovalsViewProps {
  searchQuery?: string;
  onDataChanged?: () => void;
}

export const ProfileApprovalsView: React.FC<ProfileApprovalsViewProps> = ({
  searchQuery = '',
  onDataChanged,
}) => {
  const { notify } = useToast();
  const [requests, setRequests] = useState<ProfileChangeRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('Pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reviewTarget, setReviewTarget] = useState<{
    request: ProfileChangeRequest;
    approve: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await api.getProfileChangeRequests(
        statusFilter === 'All' ? undefined : statusFilter,
      );
      setRequests(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile approval requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmReview = async (notes?: string) => {
    if (!reviewTarget) return;
    setBusy(true);
    try {
      await api.reviewProfileChangeRequest(reviewTarget.request.id, {
        approve: reviewTarget.approve,
        reviewNotes: notes,
      });
      notify(
        reviewTarget.approve
          ? `Approved profile update for ${reviewTarget.request.requesterName}.`
          : `Declined profile update for ${reviewTarget.request.requesterName}.`,
        'success',
      );
      setReviewTarget(null);
      await load();
      onDataChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to review request.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !requests.length) return <LoadingState label="Loading profile approval queue…" />;
  if (error && !requests.length) return <ErrorState message={error} onRetry={load} />;

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? requests.filter((r) =>
        `${r.requesterName} ${r.requesterEmail} ${r.requesterRole} ${r.companyName ?? ''}`
          .toLowerCase()
          .includes(q),
      )
    : requests;

  return (
    <>
      <SurfaceCard
        title="Profile change approvals"
        subtitle="Review Client and Staff profile edits before applying them to active records."
        headerRight={
          <div>
            <label htmlFor="approvals-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="approvals-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-surface-border bg-surface-card px-2.5 text-xs font-medium text-ink-primary"
            >
              <option value="Pending">Pending approval</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="All">All requests</option>
            </select>
          </div>
        }
        bodyClassName="p-0"
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No profile change requests"
            description="There are no requests matching the selected status filter."
          />
        ) : (
          <div className="divide-y divide-surface-border">
            {filtered.map((req) => (
              <div key={req.id} className="p-5 space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink-primary">
                        {req.requesterName}
                      </span>
                      <span className="text-xs text-ink-muted">({req.requesterRole})</span>
                      <StatusBadge label={req.status} />
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      <span className="font-mono">{req.requesterEmail}</span>
                      {req.companyName ? ` · ${req.companyName}` : ''} · Submitted{' '}
                      <span className="font-mono dv-num">{formatDateShort(req.createdAt)}</span>
                    </div>
                  </div>

                  {req.status === 'Pending' && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => setReviewTarget({ request: req, approve: true })}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setReviewTarget({ request: req, approve: false })}
                      >
                        Decline
                      </Button>
                    </div>
                  )}
                </div>

                <ProfileDiffGrid
                  currentValues={req.currentValues}
                  proposedValues={req.proposedValues}
                />

                {req.reviewNotes && (
                  <div className="text-xs text-ink-secondary bg-surface-raised rounded-lg px-3 py-2">
                    Reviewed by {req.reviewerName || 'Admin'}: {req.reviewNotes}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      <ConfirmDialog
        open={Boolean(reviewTarget)}
        title={reviewTarget?.approve ? 'Approve profile changes' : 'Decline profile changes'}
        description={
          reviewTarget?.approve
            ? `Apply the proposed profile changes for ${reviewTarget.request.requesterName} immediately?`
            : `Decline the profile change request from ${reviewTarget?.request.requesterName ?? ''}?`
        }
        confirmLabel={reviewTarget?.approve ? 'Approve & apply' : 'Decline request'}
        variant={reviewTarget?.approve ? 'primary' : 'danger'}
        requireReason={!reviewTarget?.approve}
        reasonLabel="Reviewer note"
        reasonPlaceholder="Explain why the request was declined"
        busy={busy}
        onCancel={() => setReviewTarget(null)}
        onConfirm={handleConfirmReview}
      />
    </>
  );
};
