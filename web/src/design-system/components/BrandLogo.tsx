import React from 'react';

interface BrandLogoProps {
  subtitle?: string;
  compact?: boolean;
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  subtitle = 'Business Support Services',
  compact = false,
  inverted = false,
}) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 28 : 32}
        height={compact ? 28 : 32}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect
          width="64"
          height="64"
          rx="12"
          fill={inverted ? '#ffffff' : '#16325b'}
        />
        <path
          d="M12 18L24.5 47H30.5L18 18H12Z"
          fill={inverted ? '#16325b' : '#ffffff'}
        />
        <path
          d="M25.5 18L36 42.5L46.5 18H52.5L39 48H33L19.5 18H25.5Z"
          fill={inverted ? '#475569' : '#93c5fd'}
        />
      </svg>

      <div className="leading-tight min-w-0">
        <div
          className={`font-semibold tracking-tight ${
            compact ? 'text-[15px]' : 'text-base'
          } ${inverted ? 'text-white' : 'text-ink-primary'}`}
        >
          Double V
        </div>
        {!compact && (
          <div
            className={`text-[12px] truncate ${
              inverted ? 'text-slate-300' : 'text-ink-muted'
            }`}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};
