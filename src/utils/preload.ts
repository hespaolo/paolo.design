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
    
    // Preload critical pages (non-blocking)
    Promise.all([
      preloadModule(() => import('../pages/Home')),
      preloadModule(() => import('../pages/Match')),
      preloadModule(() => import('../pages/World'))
    ]).catch(() => {
      // Silently handle errors
    })
  } catch (error) {
    // Silently handle errors to not block the app
  }
}
