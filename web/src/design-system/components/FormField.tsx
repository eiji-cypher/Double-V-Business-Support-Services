import React, { useId } from 'react';

export const inputBaseClass =
  'w-full h-9 rounded-lg border border-surface-border bg-surface-card px-3 text-sm text-ink-primary placeholder:text-ink-muted transition-colors duration-150 focus:border-brand-navy';

export const textareaBaseClass =
  'w-full rounded-lg border border-surface-border bg-surface-card px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted transition-colors duration-150 focus:border-brand-navy';

interface FormFieldProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: (id: string) => React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  hint,
  error,
  required,
  children,
}) => {
  const id = useId();
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[13px] font-medium text-ink-secondary mb-1.5"
      >
        {label}
        {required && (
          <span className="text-status-danger ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children(id)}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-status-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
};

