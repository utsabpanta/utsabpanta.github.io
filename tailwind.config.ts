import type { Config } from 'tailwindcss';

// Tailwind supplies the reset and utilities. The design itself lives in src/index.css.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {},
  plugins: [],
} satisfies Config;
