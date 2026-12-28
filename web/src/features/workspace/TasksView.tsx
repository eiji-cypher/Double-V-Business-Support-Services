import React, { useCallback, useEffect, useState } from 'react';
import { Archive } from 'lucide-react';
import { api } from '../../services/api';
import type { AuthUser, ComplianceTask } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Button } from '../../design-system/components/Button';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import { formatDateShort } from '../../utils/format';

interface TasksViewProps {
  user: AuthUser;
  searchQuery: string;
  onDataChanged?: () => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  user,
  searchQuery,
  onDataChanged,
}) => {
  const { notify } = useToast();
  const [tasks, setTasks] = useState<ComplianceTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [archiveTarget, setArchiveTarget] = useState<ComplianceTask | null>(null);
  const [archiving, setArchiving] = useState(false);

  const canArchive = user.role !== 'Client';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getTasks();
      setTasks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load compliance tasks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (task: ComplianceTask) => {
    try {
      await api.toggleTask(task.id, !task.isCompleted);
      await load();
      onDataChanged?.();
      notify(!task.isCompleted ? 'Task marked completed.' : 'Task reopened.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update task.', 'error');
    }
  };

  const handleConfirmArchive = async (reason?: string) => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await api.archiveItem({
        entityType: 'ComplianceTask',
        entityId: archiveTarget.id,
        reason: reason || 'Archived from tasks list',
      });
      setArchiveTarget(null);
      await load();
      onDataChanged?.();
      notify('Task moved to archive.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to archive task.', 'error');
    } finally {
      setArchiving(false);
    }
  };

  if (loading && !tasks.length) return <LoadingState label="Loading compliance tasks…" />;
  if (error && !tasks.length) return <ErrorState message={error} onRetry={load} />;

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? tasks.filter((t) =>
        `${t.title} ${t.companyName} ${t.category} ${t.priority} ${t.status}`.toLowerCase().includes(q),
      )
    : tasks;

  return (
    <>
      <SurfaceCard
        title="Compliance tasks & requests"
        subtitle="Track document requests, confirmations, and client follow-ups."
        bodyClassName="p-0"
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No compliance tasks"
            description="No tasks match your current view or search filter."
          />
        ) : (
          <ul className="divide-y divide-surface-border">
            {filtered.map((task) => (
              <li
                key={task.id}
                className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-surface-raised/60 transition-colors"
              >
                <label className="flex items-start gap-3 cursor-pointer min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={task.isCompleted}
                    onChange={() => handleToggle(task)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-navy"
                  />
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium ${
                        task.isCompleted
                          ? 'line-through text-ink-muted'
                          : 'text-ink-primary'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {task.companyName} · {task.category} · Due{' '}
                      <span className="font-mono dv-num">{formatDateShort(task.dueDate)}</span>
                    </div>
                  </div>
                </label>

                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge label={task.priority} />
                  <StatusBadge label={task.status} />
                  {canArchive && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setArchiveTarget(task)}
                    >
                      <Archive className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Archive
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </SurfaceCard>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive compliance task"
        description={
          archiveTarget
            ? `Move "${archiveTarget.title}" to Archive & Recovery?`
            : ''
        }
        confirmLabel="Archive task"
        variant="danger"
        requireReason
        busy={archiving}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
      />
    </>
  );
};

