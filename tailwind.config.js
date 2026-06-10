/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx}'
  ],
  theme: {
    // Tailwind defaults (sm..2xl) plus static mirrors of --dt-layout-breakpoint-*
    // (media queries can't read CSS vars). Keep the token mirrors in sync with
    // src/index.css if breakpoint tokens ever change.
    screens: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
      xs: '375px',
      mobile: '480px',
      tablet: '768px',
      desktop: '1024px',
      large: '1440px',
      '4k': '2560px',
    },
    extend: {
      colors: {
        stroke: 'rgba(91, 90, 84, var(--stroke-opacity, 0.8))',
        dt: {
          black: 'var(--dt-color-base-black)',
          white: 'var(--dt-color-base-white)',
          ink: 'var(--dt-color-base-ink)',
          primary: 'var(--dt-color-semantic-text-primary)',
          secondary: 'var(--dt-color-semantic-text-secondary)',
          inverse: 'var(--dt-color-semantic-text-inverse)',
          match: 'var(--dt-color-semantic-text-match)',
          world: 'var(--dt-color-semantic-text-world)',
          muted: 'var(--dt-color-semantic-text-muted)',
          'on-dark': 'var(--dt-color-semantic-text-onDark)',
          'on-dark-subtle': 'var(--dt-color-semantic-text-onDarkSubtle)',
          'on-dark-muted': 'var(--dt-color-semantic-text-onDarkMuted)',
          'on-light': 'var(--dt-color-semantic-text-onLight)',
        }
      },
      borderColor: {
        stroke: 'rgba(91, 90, 84, var(--stroke-opacity, 0.8))',
        glass: 'var(--dt-color-semantic-border-glass)',
        'glass-subtle': 'var(--dt-color-semantic-border-glassSubtle)',
        'glass-chip': 'var(--dt-color-semantic-border-glassChip)',
        ink: 'var(--dt-color-semantic-border-ink)',
        'ink-strong': 'var(--dt-color-semantic-border-inkStrong)',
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
        'dt-2xs': 'var(--dt-typography-fontSize-2xs)',
        'dt-xs': 'var(--dt-typography-fontSize-xs)',
        'dt-eyebrow': 'var(--dt-typography-fontSize-eyebrow)',
        'dt-sm': 'var(--dt-typography-fontSize-sm)',
        'dt-base': 'var(--dt-typography-fontSize-base)',
        'dt-lg': 'var(--dt-typography-fontSize-lg)',
        'dt-xl': 'var(--dt-typography-fontSize-xl)',
        'dt-2xl': 'var(--dt-typography-fontSize-2xl)',
      },
      letterSpacing: {
        'dt-tight': 'var(--dt-typography-letterSpacing-tight)',
        'dt-wide': 'var(--dt-typography-letterSpacing-wide)',
        'dt-eyebrow': 'var(--dt-typography-letterSpacing-eyebrow)',
        'dt-meta': 'var(--dt-typography-letterSpacing-meta)',
        'dt-tighter': 'var(--dt-typography-letterSpacing-tighter)',
        'dt-tightest': 'var(--dt-typography-letterSpacing-tightest)',
      },
      fontFamily: {
        'sf-pro': 'var(--font-sf-pro)',
        'futurbol': 'var(--font-futurbol)',
      },
      borderRadius: {
        'dt-sm': 'var(--dt-border-radius-sm)',
        'dt-image': 'var(--dt-border-radius-image)',
        'dt-chip': 'var(--dt-border-radius-chip)',
        'dt-card': 'var(--dt-border-radius-card)',
        'dt-card-lg': 'var(--dt-border-radius-cardLarge)',
        'dt-card-xl': 'var(--dt-border-radius-cardXl)',
        'dt-md': 'var(--dt-border-radius-md)',
        'dt-pill': 'var(--dt-border-radius-pill)',
        'dt-button': 'var(--dt-border-radius-button)',
      },
      boxShadow: {
        'dt-sm': 'var(--dt-shadow-sm)',
        'dt-md': 'var(--dt-shadow-md)',
        'dt-lg': 'var(--dt-shadow-lg)',
        'dt-xl': 'var(--dt-shadow-xl)',
        'dt-button': 'var(--dt-shadow-button)',
        'dt-button-hover': 'var(--dt-shadow-buttonHover)',
        'dt-card': 'var(--dt-shadow-card)',
        'dt-card-hover': 'var(--dt-shadow-cardHover)',
      },
      backdropBlur: {
        'dt-sm': 'var(--dt-effect-blur-sm)',
        'dt-md': 'var(--dt-effect-blur-md)',
        'dt-lg': 'var(--dt-effect-blur-lg)',
        'dt-xl': 'var(--dt-effect-blur-xl)',
      },
      blur: {
        'dt-sm': 'var(--dt-effect-blur-sm)',
        'dt-md': 'var(--dt-effect-blur-md)',
        'dt-lg': 'var(--dt-effect-blur-lg)',
        'dt-xl': 'var(--dt-effect-blur-xl)',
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
