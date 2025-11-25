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
    // Preload the logo (non-blocking)
    preloadImage('/src/assets/paolodotdesign.svg')
    
    // Note: Pages (Home, Match, World) are statically imported in App.tsx
    // so they don't need to be dynamically preloaded here
  } catch (error) {
    // Silently handle errors to not block the app
  }
}
