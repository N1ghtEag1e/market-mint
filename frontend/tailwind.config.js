/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        accent: '#6B77A9',
        'accent-dark': '#566293',
        'mint-bg': '#F0FFFA',
        'mint-soft': '#D9FAF1',
        'mint': '#B2E8D6',
        'aqua': '#90CACD',
        'mist': '#B7C6D9',
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.25rem',
      },
    },
  },
  plugins: [],
}
