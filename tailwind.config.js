/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#050508',
        charcoal: '#0d0e14',
        surface: '#13151f',
        gold: {
          DEFAULT: '#d4af37',
          light: '#f3d06b',
          muted: '#9b7e24',
        },
        royal: {
          DEFAULT: '#7c3aed',
          glow: '#a855f7',
          deep: '#2e1065',
        },
        azure: {
          DEFAULT: '#3b82f6',
          soft: '#60a5fa',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0, 0, 0, 0.45)',
        'glass-gold': '0 8px 32px rgba(212, 175, 55, 0.12)',
        'glass-purple': '0 8px 32px rgba(124, 58, 237, 0.15)',
      },
    },
  },
  plugins: [],
};
