/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#f8f8f6',
        raised: '#eeeeea',
        rest: '#c5c9c3',
        ink: { DEFAULT: '#1b1e1d', soft: '#4d524f', muted: '#676c68' },
        sea: { DEFAULT: '#0e5f63', deep: '#0a4a4d', wash: '#e2eceb' },
        danger: { DEFAULT: '#b3261e', wash: '#f8e9e7' },
      },
      borderColor: { DEFAULT: 'rgb(27 30 29 / 0.1)', strong: 'rgb(27 30 29 / 0.24)' },
      fontFamily: {
        sans: ['"Instrument Sans Variable"', 'system-ui', 'sans-serif'],
        serif: ['"Newsreader Variable"', 'Georgia', 'serif'],
      },
      transitionTimingFunction: { DEFAULT: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
}
