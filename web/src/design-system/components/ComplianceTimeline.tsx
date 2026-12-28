import React from 'react';
import { Check, AlertCircle } from 'lucide-react';
import type { TimelineItem } from '../../types';

interface ComplianceTimelineProps {
  items: TimelineItem[];
}

export const ComplianceTimeline: React.FC<ComplianceTimelineProps> = ({ items }) => {
  if (!items.length) {
    return (
      <div className="py-8 text-center text-sm text-ink-muted">
        No monthly timeline entries recorded for this fiscal year.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-2 -mx-1 px-1">
      <ol className="flex items-start justify-between min-w-[680px] pt-2">
        {items.map((item, idx) => {
          const isFiled = item.status === 'Filed';
          const isDue = item.status === 'Due';
          const isAction = item.status === 'Action Required' || item.status === 'Overdue';
          const nextFiled = idx < items.length - 1 && items[idx + 1].status === 'Filed';

          return (
            <li
              key={item.id}
              className="relative flex flex-col items-center flex-1 min-w-[56px]"
            >
              {idx < items.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`absolute top-3.5 left-1/2 w-full h-[2px] ${
                    isFiled && nextFiled
                      ? 'bg-status-positive/60'
                      : isFiled
                        ? 'bg-brand-navy/35'
                        : 'bg-surface-border'
                  }`}
                />
              )}

              <div
                className={`relative z-10 flex items-center justify-center w-7 h-7 rounded-full border-2 ${
                  isFiled
                    ? 'bg-status-positive border-status-positive text-white'
                    : isAction
                      ? 'bg-status-dangerBg border-status-danger text-status-danger'
                      : isDue
                        ? 'bg-surface-card border-brand-navy text-brand-navy'
                        : 'bg-surface-card border-slate-300 text-ink-muted'
                }`}
              >
                {isFiled ? (
                  <Check className="w-3.5 h-3.5" strokeWidth={2} />
                ) : isAction ? (
                  <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                ) : isDue ? (
                  <span className="w-2 h-2 rounded-full bg-brand-navy" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                )}
              </div>

              <span className="mt-2.5 text-xs font-medium text-ink-primary">
                {item.monthLabel}
              </span>
              <span
                className={`mt-0.5 text-[11px] font-mono dv-num text-center leading-tight ${
                  isAction
                    ? 'text-status-danger font-medium'
                    : isDue
                      ? 'text-brand-navy font-medium'
                      : 'text-ink-muted'
                }`}
              >
                {item.dueLabel || item.status}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
