/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: 'var(--dv-brand-navy)',
          navyDark: 'var(--dv-brand-navy-dark)',
          navyLight: 'var(--dv-brand-navy-light)',
          indigo: 'var(--dv-brand-indigo)',
          lavender: 'var(--dv-brand-lavender)',
        },
        surface: {
          canvas: 'var(--dv-surface-canvas)',
          card: 'var(--dv-surface-card)',
          sidebar: 'var(--dv-surface-sidebar)',
          border: 'var(--dv-border-subtle)',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.05), 0 4px 14px rgba(15, 23, 42, 0.04)',
        cardHover: '0 4px 18px rgba(15, 23, 42, 0.09)',
      },
    },
  },
  plugins: [],
};
