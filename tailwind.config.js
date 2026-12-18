/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#0B1017', 900: '#131921', 800: '#232F3E', 700: '#37475A', 600: '#4B5D73' },
        brand: { DEFAULT: '#FF9900', dark: '#E88B00', light: '#FFE2B3', soft: '#FFF6E6' },
        surface: '#F3F4F6',
        ink: '#111827',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        fadeIn: { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        slideLeft: { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } },
        slideRight: { from: { transform: 'translateX(-100%)' }, to: { transform: 'none' } },
      },
      animation: {
        'fade-in': 'fadeIn .25s ease-out both',
        'slide-left': 'slideLeft .25s ease-out both',
        'slide-right': 'slideRight .25s ease-out both',
      },
    },
  },
  plugins: [],
};
