export function formatDateShort(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthDayBadge(iso: string): { month: string; day: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { month: 'TBD', day: '--' };
  return {
    month: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    day: String(d.getDate()).padStart(2, '0'),
  };
}

export function formatPeso(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getRelativeDueBadge(dueIso: string, referenceIso = '2026-07-18'): {
  label: string;
  tone: 'red' | 'amber' | 'slate';
} {
  const due = new Date(dueIso);
  const ref = new Date(referenceIso);
  const diffDays = Math.round((due.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: `Overdue ${Math.abs(diffDays)}d`, tone: 'red' };
  if (diffDays === 0) return { label: 'Due Today', tone: 'red' };
  if (diffDays <= 7) return { label: `Due in ${diffDays} days`, tone: 'amber' };
  return { label: `Due in ${diffDays} days`, tone: 'slate' };
}
