import React from 'react';

interface SurfaceCardProps {
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  title,
  subtitle,
  icon,
  headerRight,
  children,
  className = '',
  bodyClassName = '',
}) => {
  return (
    <section
      className={`bg-surface-card rounded-xl border border-surface-border shadow-card ${className}`}
    >
      {(title || headerRight) && (
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            {icon && <span className="text-brand-navy shrink-0">{icon}</span>}
            <div className="min-w-0">
              {title && (
                <h2 className="text-[15px] font-bold text-slate-800 truncate">{title}</h2>
              )}
              {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
            </div>
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
      )}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
};
