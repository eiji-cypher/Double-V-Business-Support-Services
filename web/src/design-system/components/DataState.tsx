import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

export const LoadingState: React.FC<{ label?: string }> = ({
  label = 'Loading compliance data…',
}) => (
  <div
    role="status"
    className="rounded-xl border border-surface-border bg-surface-card p-10 text-center text-sm text-ink-muted"
  >
    {label}
  </div>
);

export const ErrorState: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div
    role="alert"
    className="rounded-xl border border-status-danger/25 bg-status-dangerBg p-5 flex flex-wrap items-center justify-between gap-4"
  >
    <div className="flex items-start gap-3">
      <AlertCircle className="w-4 h-4 text-status-danger shrink-0 mt-0.5" strokeWidth={1.5} />
      <div>
        <div className="text-sm font-medium text-status-danger">Unable to load data</div>
        <div className="text-[13px] text-ink-secondary mt-0.5">{message}</div>
      </div>
    </div>
    {onRetry && (
      <Button variant="secondary" size="sm" onClick={onRetry}>
        <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
        Try again
      </Button>
    )}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="py-10 px-4 text-center">
    <div className="text-sm font-medium text-ink-primary">{title}</div>
    {description && (
      <p className="text-[13px] text-ink-muted mt-1 max-w-md mx-auto">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

