// Preload utility for better performance
export const preloadImage = (src: string): Promise<void> => {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => resolve() // Don't reject, just resolve to not block
    img.src = src
  })
}

export const preloadModule = (importFn: () => Promise<any>): Promise<any> => {
  return importFn().catch(() => null) // Don't throw errors
}

// Preload critical assets (non-blocking)
export const preloadCriticalAssets = async () => {
  try {
    // Logo is loaded with the navbar chunk; no separate preload needed
    // Pages (Home, Match, World) are statically imported in App.tsx
  } catch (error) {
    // Silently handle errors to not block the app
  }
}
