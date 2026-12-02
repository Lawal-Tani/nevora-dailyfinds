/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        alabaster: '#FAF8F4',
        porcelain: '#FFFFFF',
        stone: {
          50: '#F6F3ED',
          100: '#F1ECE3',
          200: '#E5DDD0',
          300: '#D3C8B8',
          400: '#B5A895',
          500: '#8F8475',
          600: '#6B6257',
          700: '#4A433B',
          800: '#2A2622',
          900: '#151412',
        },
        obsidian: '#151412',
        gold: {
          100: '#F6EED9',
          200: '#E9D6A8',
          300: '#D4B062',
          400: '#BC913B',
          500: '#9F7425',
          600: '#825C1B',
          700: '#654614',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      letterSpacing: {
        editorial: '0.18em',
        brand: '0.24em',
      },
      transitionTimingFunction: {
        luxury: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
