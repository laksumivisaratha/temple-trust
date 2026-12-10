/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        temple: {
          green: '#0F3D2E',
          'green-light': '#185944',
          'green-dark': '#09281E',
          gold: '#C59B27',
          'gold-light': '#E5C358',
          ivory: '#FAF7F0',
          'ivory-dark': '#F0E9DA',
          charcoal: '#1F2421',
          saffron: '#D97724',
          'saffron-light': '#F49D4E',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 4px 24px -4px rgba(15, 61, 46, 0.08), 0 1px 4px rgba(15, 61, 46, 0.04)',
        elevated: '0 14px 40px -10px rgba(15, 61, 46, 0.14)',
      },
    },
  },
  plugins: [],
};
