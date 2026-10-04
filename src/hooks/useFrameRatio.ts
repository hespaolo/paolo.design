import { useEffect, useState, type RefObject } from 'react'

/**
 * Width / height of an element, kept current with a ResizeObserver. Undefined
 * until the first measure, so callers render their default (cover) on the
 * server and in the prerendered HTML.
 */
export function useFrameRatio(ref: RefObject<HTMLElement | null>): number | undefined {
  const [ratio, setRatio] = useState<number>()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const { width, height } = el.getBoundingClientRect()
      if (width > 0 && height > 0) setRatio(width / height)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])

  return ratio
}
