/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // Tone classes are built from strings like 'chip-' + tone, so keep them in the build.
  safelist: ['chip-ok', 'chip-warn', 'chip-bad', 'chip-br'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#2563eb', dark: '#1447e6', soft: '#eaf1ff', text: '#1d4fd8' },
        navy: { DEFAULT: '#0b1736', 2: '#13234a', 3: '#1d3b85', line: '#1b2a52' },
        flame: '#ffd166',
        ink: '#0f172a',
        mut: '#5b6476',
        line: '#e2e7f0',
        page: '#f4f6fb',
        soft: '#eef2f8',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
      keyframes: { wave: { '50%': { height: '22px' } }, pulse2: { '50%': { opacity: '.35' } } },
      animation: { wave: 'wave 1s ease-in-out infinite', pulse2: 'pulse2 1.4s infinite' },
    },
  },
  plugins: [],
};
