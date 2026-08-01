tailwind.config = {
    theme: {
      extend: {
        colors: {
          accent: 'rgb(var(--color-accent) / <alpha-value>)',
          'accent-2': 'rgb(var(--color-accent-2) / <alpha-value>)',
          dark: 'rgb(var(--color-dark) / <alpha-value>)',
          surface: 'rgb(var(--color-surface) / <alpha-value>)',
        },
        fontFamily: {
          sans: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
          display: ['Instrument Sans', 'ui-sans-serif', 'sans-serif'],
          mono: ['Geist Mono', 'ui-monospace', 'monospace'],
        }
      }
    }
  }
