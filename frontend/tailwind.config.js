/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'spatial-ink': 'var(--spatial-ink)',
        'spatial-inv': 'var(--spatial-inv)',
        'spatial-muted': 'var(--spatial-muted)',
        'spatial-teal': 'var(--spatial-teal)',
        'spatial-green': 'var(--spatial-green)',
        'spatial-amber': 'var(--spatial-amber)',
        'spatial-red': 'var(--spatial-red)',
        'spatial-red-fill': 'var(--spatial-red-fill)',
        'spatial-blue': '#0066CC',
        'code-bg': 'var(--code-bg)',
        'code-header': 'var(--code-header)',
        'code-ink': '#F5F5F7',
        'code-muted': '#A1A1AA',
        'code-accent': '#67E8F9',
        pearl: {
          DEFAULT: '#E8EAEE',
          warm: '#F6EEE0',
          glass: 'rgba(255, 255, 255, 0.36)',
          card: 'rgba(255, 255, 255, 0.78)',
          elevated: 'rgba(255, 255, 255, 0.90)',
        },
        ink: {
          DEFAULT: 'var(--spatial-ink)',
          muted: 'var(--spatial-muted)',
          subtle: '#8B909A',
        },
        icy: {
          DEFAULT: '#38BDF8',
          soft: 'rgba(56, 189, 248, 0.16)',
          deep: '#0071A4',
        },
        obsidian: {
          DEFAULT: 'var(--obsidian-bg)',
          soft: '#181A20',
          pill: 'rgba(24, 25, 29, 0.92)',
          muted: '#262932',
          50: 'var(--spatial-soft)',
          100: 'var(--spatial-soft)',
          200: 'var(--spatial-soft)',
          300: 'var(--spatial-soft)',
          400: 'var(--spatial-inv)',
        },
        surface: {
          DEFAULT: 'var(--pill-bg)',
          elevated: 'var(--glass-bg)',
          hover: 'var(--spatial-soft)',
          border: 'var(--spatial-border)',
          'border-active': 'var(--spatial-teal)',
        },
        lavender: {
          DEFAULT: 'var(--spatial-teal)',
          glow: 'rgba(56, 189, 248, 0.18)',
          light: 'var(--spatial-ink)',
          dark: '#0066CC',
        },
        nexus: {
          text: 'var(--spatial-ink)',
          muted: 'var(--spatial-muted)',
          dim: 'var(--spatial-muted)',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Cascadia Mono"', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
