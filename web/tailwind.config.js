/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        brand: {
          navy: 'var(--dv-accent)',
          navyHover: 'var(--dv-accent-hover)',
          navySoft: 'var(--dv-accent-soft)',
          navySurface: 'var(--dv-accent-surface)',
        },
        surface: {
          canvas: 'var(--dv-canvas)',
          card: 'var(--dv-surface)',
          raised: 'var(--dv-raised)',
          border: 'var(--dv-border)',
        },
        ink: {
          primary: 'var(--dv-text-primary)',
          secondary: 'var(--dv-text-secondary)',
          muted: 'var(--dv-text-muted)',
        },
        status: {
          positive: 'var(--dv-positive)',
          positiveBg: 'var(--dv-positive-bg)',
          warning: 'var(--dv-warning)',
          warningBg: 'var(--dv-warning-bg)',
          danger: 'var(--dv-danger)',
          dangerBg: 'var(--dv-danger-bg)',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04)',
        popover: '0 8px 24px rgba(15, 23, 42, 0.08)',
      },
      transitionTimingFunction: {
        dv: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
