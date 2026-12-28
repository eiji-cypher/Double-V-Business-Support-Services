import React from 'react';

export type BadgeTone = 'green' | 'amber' | 'red' | 'blue' | 'slate';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_STYLE: Record<BadgeTone, { pill: string; dot: string }> = {
  green: {
    pill: 'bg-status-positiveBg text-status-positive border-status-positive/15',
    dot: 'bg-status-positive',
  },
  amber: {
    pill: 'bg-status-warningBg text-status-warning border-status-warning/20',
    dot: 'bg-status-warning',
  },
  red: {
    pill: 'bg-status-dangerBg text-status-danger border-status-danger/20',
    dot: 'bg-status-danger',
  },
  blue: {
    pill: 'bg-brand-navySoft text-brand-navy border-brand-navy/15',
    dot: 'bg-brand-navy',
  },
  slate: {
    pill: 'bg-surface-raised text-ink-secondary border-surface-border',
    dot: 'bg-ink-muted',
  },
};

export function inferStatusTone(status: string): BadgeTone {
  const s = status.trim().toLowerCase();
  if (
    s.includes('filed') ||
    s.includes('completed') ||
    s.includes('verified') ||
    s.includes('approved') ||
    s === 'active'
  ) {
    return 'green';
  }
  if (
    s.includes('action') ||
    s.includes('overdue') ||
    s.includes('risk') ||
    s.includes('rejected') ||
    s.includes('declined') ||
    s === 'high' ||
    s === 'suspended'
  ) {
    return 'red';
  }
  if (
    s.includes('upcoming') ||
    s.includes('pending') ||
    s.includes('review') ||
    s.includes('due') ||
    s === 'medium' ||
    s === 'onboarding'
  ) {
    return 'amber';
  }
  if (
    s.includes('scheduled') ||
    s.includes('submitted') ||
    s.includes('progress') ||
    s === 'open'
  ) {
    return 'blue';
  }
  return 'slate';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, tone }) => {
  const resolved = tone ?? inferStatusTone(label);
  const styles = TONE_STYLE[resolved];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${styles.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${styles.dot}`} aria-hidden="true" />
      {label}
    </span>
  );
};
