/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#FAF9F6',
          secondary: '#F0EEE8',
          tertiary: '#E5E2D9',
        },
        text: {
          primary: '#1C1C1C',
          secondary: '#525252',
          muted: '#9E9E9E',
        },
        brand: {
          DEFAULT: '#D47A3A',
          hover: '#C0682E',
          secondary: '#3A7D6B',
          accent: '#E86C5A',
        },
        border: {
          DEFAULT: '#D9D5CC',
          focus: '#D47A3A',
        },
      },
      spacing: {
        0: '0',
        1: '0.25rem',
        2: '0.5rem',
        3: '0.75rem',
        4: '1rem',
        5: '1.25rem',
        6: '1.5rem',
        8: '2rem',
        10: '2.5rem',
        12: '3rem',
        16: '4rem',
      },
      borderRadius: {
        none: '0',
        sm: '0.25rem',
        md: '0.5rem',
        lg: '0.75rem',
        xl: '1rem',
        full: '9999px',
      },
      boxShadow: {
        sm: '0 1px 2px rgba(0, 0, 0, 0.05)',
        md: '0 2px 8px rgba(0, 0, 0, 0.06)',
        lg: '0 4px 12px rgba(0, 0, 0, 0.08)',
        xl: '0 8px 24px rgba(0, 0, 0, 0.10)',
        focus: '0 0 0 2px #FAF9F6, 0 0 0 4px #D47A3A',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'display-xl': ['3rem', { lineHeight: '1.1' }],
        'display-lg': ['2.25rem', { lineHeight: '1.15' }],
        'display-md': ['1.75rem', { lineHeight: '1.2' }],
        'display-sm': ['1.25rem', { lineHeight: '1.3' }],
        'body-lg': ['1.125rem', { lineHeight: '1.6' }],
        'body-md': ['1rem', { lineHeight: '1.6' }],
        'body-sm': ['0.875rem', { lineHeight: '1.5' }],
        caption: ['0.75rem', { lineHeight: '1.4' }],
      },
      fontWeight: {
        regular: '400',
        medium: '500',
        semibold: '600',
        bold: '700',
      },
    },
    plugins: [],
  },
}
