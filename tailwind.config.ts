import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        wine: 'rgb(var(--wine-rgb) / <alpha-value>)',
        cherry: 'rgb(var(--cherry-rgb) / <alpha-value>)',
        tomato: 'rgb(var(--tomato-rgb) / <alpha-value>)',
        ivory: 'rgb(var(--ivory-rgb) / <alpha-value>)',
        cream: 'rgb(var(--cream-rgb) / <alpha-value>)',
        olive: 'rgb(var(--olive-rgb) / <alpha-value>)',
        sage: 'rgb(var(--sage-rgb) / <alpha-value>)',
        gold: 'rgb(var(--gold-rgb) / <alpha-value>)',
        espresso: 'rgb(var(--espresso-rgb) / <alpha-value>)',
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        script: ['var(--font-script)', 'cursive'],
      },
      fontSize: {
        hero: ['var(--text-hero)', { lineHeight: '1.02', letterSpacing: '-0.02em' }],
        h2: ['var(--text-h2)', { lineHeight: '1.06', letterSpacing: '-0.015em' }],
        h3: ['var(--text-h3)', { lineHeight: '1.15', letterSpacing: '-0.01em' }],
      },
      transitionTimingFunction: {
        atelier: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
      },
      boxShadow: {
        warm: '0 22px 48px -18px rgba(41, 32, 29, 0.35)',
        plate: '0 18px 34px -10px rgba(24, 12, 10, 0.48), 0 4px 10px -2px rgba(24, 12, 10, 0.25)',
      },
    },
  },
  plugins: [],
};

export default config;
