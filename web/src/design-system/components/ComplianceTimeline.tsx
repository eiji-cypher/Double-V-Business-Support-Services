import React from 'react';
import { Check, AlertCircle } from 'lucide-react';
import type { TimelineItem } from '../../types';

interface ComplianceTimelineProps {
  items: TimelineItem[];
}

export const ComplianceTimeline: React.FC<ComplianceTimelineProps> = ({ items }) => {
  if (!items.length) {
    return (
      <div className="py-6 text-center text-sm text-slate-400">
        No monthly timeline records for this fiscal year.
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="min-w-[540px] pt-3 pb-1 px-2">
        <div className="relative flex items-start justify-between">
          {items.map((item, idx) => {
            const isFiled = item.status === 'Filed';
            const isDue = item.status === 'Due';
            const isAction = item.status === 'Action Required';
            const nextItem = items[idx + 1];
            const lineIsGreen = isFiled && (nextItem?.status === 'Filed' || nextItem?.status === 'Due');

            return (
              <div key={item.id} className="relative flex-1 flex flex-col items-center">
                {/* Connecting track segment to next node */}
                {idx < items.length - 1 && (
                  <div
                    className={`absolute top-3 left-1/2 w-full h-[2.5px] z-0 ${
                      lineIsGreen ? 'bg-[#3b9a57]' : 'bg-slate-200'
                    }`}
                  />
                )}

                {/* Node Circle */}
                <div className="relative z-10 flex items-center justify-center">
                  {isFiled ? (
                    <div className="w-6 h-6 rounded-full bg-[#3b9a57] text-white flex items-center justify-center shadow-sm">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  ) : isAction ? (
                    <div className="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-sm">
                      <AlertCircle className="w-3.5 h-3.5" />
                    </div>
                  ) : isDue ? (
                    <div className="w-6 h-6 rounded-full bg-[#e8f0fe] border-2 border-[#2e62a6] flex items-center justify-center shadow-sm">
                      <div className="w-2 h-2 rounded-full bg-[#2e62a6]" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-white border-2 border-slate-300" />
                  )}
                </div>

                {/* Month & Status Caption */}
                <div className="mt-2.5 text-center leading-tight">
                  <div
                    className={`text-xs font-bold ${
                      isDue ? 'text-[#1c355e]' : 'text-slate-700'
                    }`}
                  >
                    {item.monthLabel}
                  </div>
                  <div
                    className={`mt-0.5 text-[11px] font-medium ${
                      isDue
                        ? 'text-[#2e62a6] font-semibold'
                        : isAction
                          ? 'text-rose-600 font-semibold'
                          : 'text-slate-500'
                    }`}
                  >
                    {item.dueLabel || item.status}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
