import { addResourceHints, preloadCriticalResources, lazyLoadNonCritical } from './performance'

// Preload utility for better performance
export const preloadImage = (src: string): Promise<void> => {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => resolve()
    img.src = src
  })
}

export const preloadModule = (importFn: () => Promise<any>): Promise<any> => {
  return importFn().catch(() => null)
}

// Preload critical assets (non-blocking)
export const preloadCriticalAssets = async () => {
  try {
    // Add resource hints for external domains
    addResourceHints()
    
    // Preload critical resources
    preloadCriticalResources()
    
    // Lazy load non-critical resources
    lazyLoadNonCritical()
  } catch (error) {
    // Silently handle errors
  }
}
