/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx}'
  ],
  theme: {
    extend: {
      colors: {
        stroke: 'rgba(91, 90, 84, var(--stroke-opacity, 0.8))',
        dt: {
          black: 'var(--dt-color-base-black)',
          white: 'var(--dt-color-base-white)',
          primary: 'var(--dt-color-semantic-text-primary)',
          secondary: 'var(--dt-color-semantic-text-secondary)',
          inverse: 'var(--dt-color-semantic-text-inverse)',
          match: 'var(--dt-color-semantic-text-match)',
          world: 'var(--dt-color-semantic-text-world)',
        }
      },
      borderColor: {
        stroke: 'rgba(91, 90, 84, var(--stroke-opacity, 0.8))',
        glass: 'var(--dt-color-semantic-border-glass)',
        'glass-subtle': 'var(--dt-color-semantic-border-glassSubtle)',
      },
      borderWidth: {
        stroke: 'var(--stroke-width, 2px)'
      },
      spacing: {
        'dt-1': 'var(--dt-spacing-1)',
        'dt-2': 'var(--dt-spacing-2)',
        'dt-3': 'var(--dt-spacing-3)',
        'dt-4': 'var(--dt-spacing-4)',
        'dt-5': 'var(--dt-spacing-5)',
        'dt-6': 'var(--dt-spacing-6)',
        'dt-7': 'var(--dt-spacing-7)',
        'dt-8': 'var(--dt-spacing-8)',
        'dt-9': 'var(--dt-spacing-9)',
        'dt-10': 'var(--dt-spacing-10)',
        'dt-12': 'var(--dt-spacing-12)',
        'dt-14': 'var(--dt-spacing-14)',
        'dt-15': 'var(--dt-spacing-15)',
        'dt-16': 'var(--dt-spacing-16)',
        'dt-18': 'var(--dt-spacing-18)',
        'dt-20': 'var(--dt-spacing-20)',
        'dt-24': 'var(--dt-spacing-24)',
      },
      fontSize: {
        'dt-xs': 'var(--dt-typography-fontSize-xs)',
        'dt-sm': 'var(--dt-typography-fontSize-sm)',
        'dt-base': 'var(--dt-typography-fontSize-base)',
        'dt-lg': 'var(--dt-typography-fontSize-lg)',
        'dt-xl': 'var(--dt-typography-fontSize-xl)',
        'dt-2xl': 'var(--dt-typography-fontSize-2xl)',
      },
      fontFamily: {
        'sf-pro': 'var(--font-sf-pro)',
        'futurbol': 'var(--font-futurbol)',
      },
      borderRadius: {
        'dt-sm': 'var(--dt-border-radius-sm)',
        'dt-md': 'var(--dt-border-radius-md)',
        'dt-pill': 'var(--dt-border-radius-pill)',
        'dt-button': 'var(--dt-border-radius-button)',
      },
      boxShadow: {
        'dt-sm': 'var(--dt-shadow-sm)',
        'dt-md': 'var(--dt-shadow-md)',
        'dt-lg': 'var(--dt-shadow-lg)',
        'dt-button': 'var(--dt-shadow-button)',
      },
      transitionDuration: {
        'dt-fast': 'var(--dt-transition-duration-fast)',
        'dt-normal': 'var(--dt-transition-duration-normal)',
        'dt-medium': 'var(--dt-transition-duration-medium)',
        'dt-slow': 'var(--dt-transition-duration-slow)',
      },
      zIndex: {
        'dt-base': 'var(--dt-layout-zIndex-base)',
        'dt-nav': 'var(--dt-layout-zIndex-navigation)',
        'dt-overlay': 'var(--dt-layout-zIndex-overlay)',
      },
      backgroundColor: {
        glass: 'var(--dt-color-semantic-background-glass)',
        'glass-subtle': 'var(--dt-color-semantic-background-glassSubtle)',
        'glass-strong': 'var(--dt-color-semantic-background-glassStrong)',
      },
    }
  },
  plugins: []
}
