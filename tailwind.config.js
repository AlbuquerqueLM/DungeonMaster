/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Paleta de alto contraste Dark Mode (CSS Variables dinâmicas)
        dm: {
          bg: 'rgb(var(--dm-bg) / <alpha-value>)',
          surface: 'rgb(var(--dm-surface) / <alpha-value>)',
          border: 'rgb(var(--dm-border) / <alpha-value>)',
          text: 'rgb(var(--dm-text) / <alpha-value>)',
          muted: 'rgb(var(--dm-muted) / <alpha-value>)',
          accent: 'rgb(var(--dm-accent) / <alpha-value>)',
          danger: 'rgb(var(--dm-danger) / <alpha-value>)',
          success: 'rgb(var(--dm-success) / <alpha-value>)',
          warning: 'rgb(var(--dm-warning) / <alpha-value>)',
          // Novos tokens do Design System (Passo 04/50)
          'bg-void': 'var(--dm-bg-void)',
          'bg-obsidian': 'var(--dm-bg-obsidian)',
          'bg-slate': 'var(--dm-bg-slate)',
          'bg-elevated': 'var(--dm-bg-elevated)',
          'bg-interactive': 'var(--dm-bg-interactive)',
          'accent-gold': 'var(--dm-accent-gold)',
          'accent-crimson': 'var(--dm-accent-crimson)',
          'accent-emerald': 'var(--dm-accent-emerald)',
          'accent-arcane': 'var(--dm-accent-arcane)',
          'text-primary': 'var(--dm-text-primary)',
          'text-secondary': 'var(--dm-text-secondary)',
          'text-muted': 'var(--dm-text-muted)',
          'border-subtle': 'var(--dm-border-subtle)',
          'border-strong': 'var(--dm-border-strong)',
          'shadow-glow-gold': 'var(--dm-shadow-glow-gold)',
          'shadow-glow-crimson': 'var(--dm-shadow-glow-crimson)',
          'shadow-glow-arcane': 'var(--dm-shadow-glow-arcane)',
        },
      },
      fontFamily: {
        display: ['var(--dm-font-display)', 'serif'],
        ui: ['var(--dm-font-ui)', 'sans-serif'],
        mono: ['var(--dm-font-mono)', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};
