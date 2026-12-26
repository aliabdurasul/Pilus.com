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
          primary: '#FAF9F7',
          secondary: '#F0EEE8',
          tertiary: '#E5E2D9',
          inverse: '#1C1C1C',
        },
        surface: {
          DEFAULT: '#FFFFFF',
        },
        soft: {
          DEFAULT: '#FCECE8',
        },
        text: {
          primary: '#242321',
          secondary: '#85817B',
          muted: '#A6A29B',
          inverse: '#FAF9F7',
        },
        brand: {
          DEFAULT: '#E8503A',
          primary: '#E8503A',
          'primary-hover': '#C93A26',
          'primary-active': '#A92F1F',
          hover: '#C93A26',
          secondary: '#3A7D6B',
          'secondary-hover': '#2F6E57',
          accent: '#E86C5A',
        },
        border: {
          DEFAULT: '#EBE8E3',
          focus: '#E8503A',
        },
        color: {
          success: '#248A62',
          'success-strong': '#1D6E4D',
          warning: '#D99A35',
          error: '#E86C5A',
          'error-strong': '#C93A26',
          info: '#3A7ABF',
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
        focus: '0 0 0 2px #FAF9F7, 0 0 0 4px #E8503A',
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
  },
  plugins: [],
}
