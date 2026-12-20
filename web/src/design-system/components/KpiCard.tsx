import React from 'react';
import { Info } from 'lucide-react';

export type KpiVariant = 'navy' | 'green' | 'amber' | 'red' | 'lavender';

interface KpiCardProps {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  sublabel?: string;
  variant: KpiVariant;
  showInfo?: boolean;
  onClick?: () => void;
}

const variantClasses: Record<KpiVariant, string> = {
  navy: 'text-white border-transparent',
  green: 'bg-[#e7f6ec] text-[#175e34] border-[#d3eedb]',
  amber: 'bg-[#fef7e0] text-[#8a5b08] border-[#f9e9b8]',
  red: 'bg-[#fdebec] text-[#9b242c] border-[#f9d5d8]',
  lavender: 'bg-[#efeafd] text-[#452f96] border-[#dfd6fb]',
};

const iconBgClasses: Record<KpiVariant, string> = {
  navy: 'text-blue-100',
  green: 'text-[#1d6b3c]',
  amber: 'text-[#b57909]',
  red: 'text-[#b91c1c]',
  lavender: 'text-[#5b3fd1]',
};

export const KpiCard: React.FC<KpiCardProps> = ({
  icon,
  value,
  label,
  sublabel,
  variant,
  showInfo = false,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      style={variant === 'navy' ? { background: 'var(--dv-kpi-navy-bg)' } : undefined}
      className={`rounded-xl border px-4 py-4 shadow-card transition-all duration-150 flex items-center gap-3.5 ${
        variantClasses[variant]
      } ${onClick ? 'cursor-pointer hover:shadow-cardHover hover:-translate-y-0.5' : ''}`}
    >
      <div className={`shrink-0 ${iconBgClasses[variant]}`}>{icon}</div>
      <div className="min-w-0">
        <div className="text-[28px] font-bold leading-none tracking-tight">{value}</div>
        <div
          className={`mt-1.5 flex items-center gap-1 text-[13px] font-semibold leading-tight ${
            variant === 'navy' ? 'text-blue-100' : 'text-slate-700'
          }`}
        >
          <span className="truncate">{label}</span>
          {showInfo && (
            <Info
              className={`w-3.5 h-3.5 shrink-0 ${
                variant === 'navy' ? 'text-blue-200/80' : 'text-slate-400'
              }`}
            />
          )}
        </div>
        {sublabel && (
          <div
            className={`text-[11px] mt-0.5 ${
              variant === 'navy' ? 'text-blue-200/80' : 'text-slate-500'
            }`}
          >
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
};
