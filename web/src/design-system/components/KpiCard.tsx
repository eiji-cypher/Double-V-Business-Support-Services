import React from 'react';

export type KpiTone = 'accent' | 'positive' | 'warning' | 'danger' | 'neutral';

interface KpiCardProps {
  value: string | number;
  label: string;
  sublabel?: string;
  tone?: KpiTone;
  onClick?: () => void;
}

const INDICATOR_CLASSES: Record<KpiTone, string> = {
  accent: 'bg-brand-navy',
  positive: 'bg-status-positive',
  warning: 'bg-status-warning',
  danger: 'bg-status-danger',
  neutral: 'bg-ink-muted',
};

const VALUE_CLASSES: Record<KpiTone, string> = {
  accent: 'text-brand-navy',
  positive: 'text-ink-primary',
  warning: 'text-ink-primary',
  danger: 'text-status-danger',
  neutral: 'text-ink-primary',
};

export const KpiCard: React.FC<KpiCardProps> = ({
  value,
  label,
  sublabel,
  tone = 'neutral',
  onClick,
}) => {
  const content = (
    <>
      <div className="flex items-center gap-2">
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${INDICATOR_CLASSES[tone]}`}
          aria-hidden="true"
        />
        <span className="text-[13px] font-medium text-ink-secondary truncate">{label}</span>
      </div>
      <div className={`mt-3 text-[28px] font-medium leading-none tracking-tight dv-num ${VALUE_CLASSES[tone]}`}>
        {value}
      </div>
      {sublabel && (
        <div className="mt-2 text-xs text-ink-muted truncate">{sublabel}</div>
      )}
    </>
  );

  const baseClass =
    'w-full text-left rounded-xl border border-surface-border bg-surface-card p-5 shadow-card transition-colors duration-150 ease-dv';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} hover:bg-surface-raised cursor-pointer`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
};
