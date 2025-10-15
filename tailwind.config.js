/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx}'
  ],
  theme: {
    extend: {
      colors: {
        stroke: 'rgba(91, 90, 84, var(--stroke-opacity, 0.8))'
      },
      borderColor: {
        stroke: 'rgba(91, 90, 84, var(--stroke-opacity, 0.8))'
      },
      borderWidth: {
        stroke: 'var(--stroke-width, 2px)'
      }
    }
  },
  plugins: []
}
