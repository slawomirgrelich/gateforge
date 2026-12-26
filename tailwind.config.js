/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        graphite: { 950: '#0b0b0f', 900: '#121218', 800: '#1a1a23', 700: '#252531' },
        gold: { 300: '#f4d98a', 400: '#e6bd54', 500: '#c99a2e', 600: '#8f6d1c' },
      },
      fontFamily: { display: ['Cinzel', 'Georgia', 'serif'] },
    },
  },
  plugins: [],
};
