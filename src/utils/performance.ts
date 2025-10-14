/**
 * Performance utilities to prevent forced reflows and optimize rendering
 */

/**
 * Batches DOM updates using requestAnimationFrame to prevent forced reflows
 * @param callback Function to execute in the next animation frame
 */
export const batchDOMUpdate = (callback: () => void): void => {
  requestAnimationFrame(callback)
}

/**
 * Debounces a function to prevent excessive calls
 * @param func Function to debounce
 * @param wait Delay in milliseconds
 * @returns Debounced function
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: number | null = null
  
  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout)
    }
    timeout = window.setTimeout(() => func(...args), wait)
  }
}

/**
 * Throttles a function to limit execution frequency
 * @param func Function to throttle
 * @param limit Time limit in milliseconds
 * @returns Throttled function
 */
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean = false
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

/**
 * Creates a CSS class with GPU acceleration properties
 * @param baseClass Base CSS class name
 * @returns CSS class with performance optimizations
 */
export const createOptimizedCSSClass = (baseClass: string): string => {
  return `
    .${baseClass} {
      transform: translateZ(0);
      will-change: transform;
      contain: layout style paint;
      backface-visibility: hidden;
    }
  `
}

/**
 * Checks if an element is in the viewport to optimize rendering
 * @param element DOM element to check
 * @returns Boolean indicating if element is in viewport
 */
export const isInViewport = (element: Element): boolean => {
  const rect = element.getBoundingClientRect()
  return (
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
    rect.right <= (window.innerWidth || document.documentElement.clientWidth)
  )
}

/**
 * Optimizes scroll events by using passive listeners
 * @param element Element to attach scroll listener to
 * @param callback Scroll event callback
 * @returns Cleanup function
 */
export const addOptimizedScrollListener = (
  element: Element,
  callback: (event: Event) => void
): (() => void) => {
  const options: AddEventListenerOptions = { passive: true }
  element.addEventListener('scroll', callback, options)
  
  return () => {
    element.removeEventListener('scroll', callback, options)
  }
}

/**
 * Resource hints for better network performance
 * Adds preconnect hints for external resources
 */
export const addResourceHints = (): void => {
  const preconnectDomains = [
    'https://fonts.googleapis.com',
    'https://fonts.gstatic.com'
  ]
  
  preconnectDomains.forEach(domain => {
    const link = document.createElement('link')
    link.rel = 'preconnect'
    link.href = domain
    link.crossOrigin = 'anonymous'
    document.head.appendChild(link)
  })
}

/**
 * Critical resource preloading
 * Preloads essential resources for faster initial load
 */
export const preloadCriticalResources = (): void => {
  const criticalResources = [
    { href: '/src/index.css', as: 'style' },
    { href: '/src/assets/paolodotdesign.svg', as: 'image', type: 'image/svg+xml' }
  ]
  
  criticalResources.forEach(resource => {
    const link = document.createElement('link')
    link.rel = 'preload'
    link.href = resource.href
    link.as = resource.as
    if (resource.type) {
      link.type = resource.type
    }
    document.head.appendChild(link)
  })
}

/**
 * Lazy load non-critical resources
 * Loads non-essential resources after initial render
 */
export const lazyLoadNonCritical = (): void => {
  requestIdleCallback(() => {
    // Preload other page components
    import('../pages/Home').catch(() => {})
    import('../pages/Match').catch(() => {})
    import('../pages/World').catch(() => {})
  })
}
