import { getResponsiveImageProps } from './imageVariants'

// Warms the cache with the same candidate the <img> will pick. Setting only
// `src` fetched the full 1600px file, and the element that rendered afterwards
// carried a srcset and chose the 600 or 1200px sibling: two downloads, and the
// first paint waited for the bigger one.
export const preloadImage = (src: string): Promise<void> => {
  return new Promise(resolve => {
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => resolve() // Don't reject, just resolve to not block
    const props = getResponsiveImageProps(src)
    if (props.srcSet) {
      img.sizes = props.sizes ?? ''
      img.srcset = props.srcSet
    }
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
