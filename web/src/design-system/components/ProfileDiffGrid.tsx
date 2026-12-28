import React from 'react';

export const PROFILE_FIELD_LABELS: Record<string, string> = {
  fullName: 'Full name',
  phone: 'Phone number',
  department: 'Department',
  companyName: 'Company name',
  rdoCode: 'BIR RDO code',
  industry: 'Industry',
  businessAddress: 'Business address',
  contactPerson: 'Primary contact',
  contactPhone: 'Contact phone',
};

interface ProfileDiffGridProps {
  currentValues: Record<string, string | null | undefined>;
  proposedValues: Record<string, string | null | undefined>;
}

export const ProfileDiffGrid: React.FC<ProfileDiffGridProps> = ({
  currentValues,
  proposedValues,
}) => {
  const keys = Object.keys(proposedValues);
  const changed = keys.filter(
    (k) => (currentValues[k] || '') !== (proposedValues[k] || ''),
  );

  if (!changed.length) {
    return (
      <div className="text-xs text-ink-muted py-2">
        No field value differences detected.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      {changed.map((key) => (
        <div
          key={key}
          className="rounded-lg border border-surface-border bg-surface-raised px-3 py-2.5"
        >
          <div className="text-xs font-medium text-ink-muted">
            {PROFILE_FIELD_LABELS[key] || key}
          </div>
          <div className="mt-1 text-xs text-ink-muted line-through">
            {currentValues[key] || 'Empty'}
          </div>
          <div className="mt-0.5 text-[13px] font-medium text-ink-primary">
            {proposedValues[key] || 'Empty'}
          </div>
        </div>
      ))}
    </div>
  );
};

