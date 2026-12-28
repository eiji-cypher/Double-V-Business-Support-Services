export function getCurrentFiscalYear(): number {
  return new Date().getFullYear();
}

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
    month: d.toLocaleDateString('en-US', { month: 'short' }),
    day: String(d.getDate()).padStart(2, '0'),
  };
}

export function formatPeso(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatComplianceRate(rate: number): string {
  return `${Number(rate).toFixed(1)}%`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getRelativeDueBadge(
  dueIso: string,
  referenceDate: Date | string = new Date(),
): {
  label: string;
  tone: 'red' | 'amber' | 'slate';
} {
  const due = new Date(dueIso);
  const ref = typeof referenceDate === 'string' ? new Date(referenceDate) : referenceDate;
  if (Number.isNaN(due.getTime()) || Number.isNaN(ref.getTime())) {
    return { label: 'Scheduled', tone: 'slate' };
  }

  const dueStart = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const refStart = Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const diffDays = Math.round((dueStart - refStart) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: `${Math.abs(diffDays)}d overdue`, tone: 'red' };
  if (diffDays === 0) return { label: 'Due today', tone: 'red' };
  if (diffDays === 1) return { label: 'Due tomorrow', tone: 'amber' };
  if (diffDays <= 7) return { label: `Due in ${diffDays} days`, tone: 'amber' };
  return { label: `Due in ${diffDays} days`, tone: 'slate' };
}
