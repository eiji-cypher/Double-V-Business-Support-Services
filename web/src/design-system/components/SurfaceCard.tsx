import React from 'react';

interface SurfaceCardProps {
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  title,
  subtitle,
  headerRight,
  children,
  className = '',
  bodyClassName = 'p-5',
}) => {
  return (
    <section
      className={`bg-surface-card rounded-xl border border-surface-border shadow-card ${className}`}
    >
      {(title || headerRight) && (
        <div className="px-5 py-4 border-b border-surface-border flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[15px] font-semibold text-ink-primary leading-snug">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-[13px] text-ink-muted mt-0.5">{subtitle}</p>
            )}
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
};
