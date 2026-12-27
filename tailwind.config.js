/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FFF8EF',
        tomato: {
          DEFAULT: '#C7432B',
          dark: '#A83520',
          light: '#FCECE8',
        },
        forest: {
          DEFAULT: '#24483D',
          dark: '#1B362E',
          light: '#E7EFEA',
        },
        saffron: {
          DEFAULT: '#F2C66D',
          dark: '#D4A13F',
          light: '#FDF4E0',
        },
        charcoal: {
          DEFAULT: '#252522',
          muted: '#5C5B55',
          soft: '#8A887E',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        devanagari: ['"Noto Sans Devanagari"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 6px 24px -10px rgba(37, 37, 34, 0.08), 0 2px 6px -2px rgba(37, 37, 34, 0.04)',
        'card-hover': '0 14px 36px -12px rgba(37, 37, 34, 0.14), 0 4px 12px -4px rgba(37, 37, 34, 0.06)',
        nav: '0 4px 20px -6px rgba(37, 37, 34, 0.07)',
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      animation: {
        'fade-up': 'fadeUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fadeIn 0.35s ease both',
      },
      keyframes: {
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
