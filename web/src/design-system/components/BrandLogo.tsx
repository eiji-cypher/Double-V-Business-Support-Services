import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  inverted?: boolean;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  inverted = false,
  subtitle = 'Advisory & Tax Services',
}) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Stylized Double V geometric emblem matching sample UI */}
      <svg
        width={compact ? 32 : 40}
        height={compact ? 32 : 40}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <path
          d="M6 10H14.5L23.5 31.5L19.2 40L6 10Z"
          fill={inverted ? '#93C5FD' : '#1C355E'}
        />
        <path
          d="M18.5 10H26.2L31 22.8L35.8 10H43L31.4 40H24.2L18.5 10Z"
          fill={inverted ? '#FFFFFF' : '#2E62A6'}
        />
        <path
          d="M23.5 31.5L27.4 22.5L31.4 40H24.2L23.5 31.5Z"
          fill={inverted ? '#60A5FA' : '#102446'}
        />
      </svg>

      <div className="leading-tight">
        <div
          className={`font-extrabold tracking-tight ${
            compact ? 'text-base' : 'text-[20px]'
          } ${inverted ? 'text-white' : 'text-[#183059]'}`}
        >
          Double V
        </div>
        {!compact && (
          <div
            className={`text-[11px] font-medium ${
              inverted ? 'text-blue-200' : 'text-slate-500'
            }`}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};
