/** @type {import('tailwindcss').Config} */
const v = (n) => `var(--${n})`;
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        surface2: v('surface-2'),
        ink: v('ink'),
        ink2: v('ink-2'),
        muted: v('muted'),
        line: v('line'),
        brand: { DEFAULT: v('brand'), ink: v('brand-ink'), soft: v('brand-soft'), 2: v('brand-2') },
        flame: { DEFAULT: v('flame'), ink: v('flame-ink') },
        side: { DEFAULT: v('side'), ink: v('side-ink'), hover: v('side-hover') },
        hot: { DEFAULT: v('hot'), soft: v('hot-soft') },
        warm: { DEFAULT: v('warm'), soft: v('warm-soft') },
        cold: { DEFAULT: v('cold'), soft: v('cold-soft') },
        ok: { DEFAULT: v('ok'), soft: v('ok-soft') },
        danger: { DEFAULT: v('danger'), soft: v('danger-soft') },
        violet: { DEFAULT: v('violet'), soft: v('violet-soft') },
        chat: v('chat'),
        bin: v('b-in'),
        bout: v('b-out'),
        bai: v('b-ai'),
        wa: '#25D366',
      },
      fontFamily: {
        display: ['Outfit', 'Segoe UI', 'system-ui', 'sans-serif'],
        body: ['"Hanken Grotesk"', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: 'var(--shadow)',
        lift: '0 18px 40px -18px rgba(16,24,48,.3)',
        pri: '0 8px 18px -8px rgba(37,99,235,.7), inset 0 1px 0 rgba(255,255,255,.22)',
      },
      borderRadius: { xl2: '18px' },
      screens: { xs: '520px', md: '861px', lg: '1101px', xl: '1281px' },
      keyframes: {
        tin: { from: { transform: 'translateY(8px)', opacity: 0 } },
        sheet: { from: { transform: 'translateY(40px)', opacity: 0.4 } },
        bl: { '0%,80%,100%': { opacity: 0.25 }, '40%': { opacity: 1 } },
        shake: { '20%,60%': { transform: 'translateX(-8px)' }, '40%,80%': { transform: 'translateX(8px)' } },
      },
      animation: {
        tin: 'tin .25s ease',
        sheet: 'sheet .25s ease',
        bl: 'bl 1s infinite',
        shake: 'shake .4s',
      },
    },
  },
  plugins: [],
};
