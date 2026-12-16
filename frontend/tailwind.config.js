/** @type {import('tailwindcss').Config} */
export default {
  future: { hoverOnlyWhenSupported: true },
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: { DEFAULT: '#FBF7F2', deep: '#F3ECE2' },
        champagne: { DEFAULT: '#C6A15B', light: '#E6D3A3', dark: '#8F7230' },
        blush: { DEFAULT: '#F2D7D5', light: '#F9ECEA', deep: '#E4B8B4' },
        charcoal: { DEFAULT: '#2B2B2D', soft: '#4A4A4E', muted: '#76767B' },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Jost', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { luxe: '0.22em' },
      boxShadow: {
        soft: '0 10px 40px -12px rgba(43,43,45,0.18)',
        gold: '0 8px 30px -10px rgba(198,161,91,0.55)',
      },
      transitionTimingFunction: { luxe: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
};
