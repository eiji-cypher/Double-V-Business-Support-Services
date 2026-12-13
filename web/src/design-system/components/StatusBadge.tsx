import React from 'react';

interface StatusBadgeProps {
  label: string;
  tone?: 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'purple';
}

const toneMap: Record<NonNullable<StatusBadgeProps['tone']>, string> = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-rose-50 text-rose-700 border-rose-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
  purple: 'bg-violet-50 text-violet-700 border-violet-200',
};

export function inferStatusTone(status: string): NonNullable<StatusBadgeProps['tone']> {
  const s = status.toLowerCase();
  if (['filed', 'verified', 'completed', 'active'].includes(s)) return 'green';
  if (['upcoming', 'in review', 'in progress', 'submitted', 'onboarding'].includes(s)) return 'amber';
  if (['action required', 'overdue', 'at risk', 'needs revision', 'due today', 'high', 'suspended'].includes(s))
    return 'red';
  if (['superadmin'].includes(s)) return 'purple';
  if (['admin', 'staff'].includes(s)) return 'blue';
  return 'slate';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, tone }) => {
  const resolved = tone ?? inferStatusTone(label);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${toneMap[resolved]}`}
    >
      {label}
    </span>
  );
};
