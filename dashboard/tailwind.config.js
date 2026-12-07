/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          black: '#110A06',
          evergreen: '#1B110B',
          green: '#2A1B12',
          neon: '#4ADE80',
          cyan: '#38BDF8',
          amber: '#F59E0B',
          red: '#F87171',
          soft: '#DFCDBA',
          ink: '#FFF7ED',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'glow-green': '0 0 24px rgba(74, 222, 128, 0.35)',
        'glow-amber': '0 0 22px rgba(245, 158, 11, 0.35)',
        'glow-red': '0 0 20px rgba(248, 113, 113, 0.35)',
      },
    },
  },
  plugins: [],
};
