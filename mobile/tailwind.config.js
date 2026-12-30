const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: Object.fromEntries(['canvas', 'panel', 'chip', 'line', 'ink', 'muted', 'faint', 'positive', 'negative', 'accent', 'inverse'].map((c) => [c, token(c)])),
    },
  },
};
