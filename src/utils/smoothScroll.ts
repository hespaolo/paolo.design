// Eased window-scroll helper. Unlike native `scrollTo({ behavior: 'smooth' })`,
// this gives us control over duration and easing so long jumps don't feel abrupt.

type SmoothScrollOptions = {
  /** Animation length in ms. Omit to scale with distance (slower for longer jumps). */
  duration?: number
}

// easeInOutCubic: gentle acceleration in, gentle deceleration out.
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/**
 * Smoothly scroll the window to an absolute Y position.
 * - Jumps instantly when the user prefers reduced motion.
 * - Bails out if the user scrolls manually mid-animation, so it never fights them.
 */
export function smoothScrollTo(targetTop: number, { duration }: SmoothScrollOptions = {}): void {
  if (typeof window === 'undefined') return
  const top = Math.max(0, targetTop)

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo({ top })
    return
  }

  const start = window.pageYOffset
  const distance = top - start
  if (distance === 0) return

  // Distance-aware default: short jumps stay snappy, long jumps glide.
  const dur = duration ?? Math.min(1300, Math.max(550, Math.abs(distance) * 0.6))

  let startTime: number | null = null
  let cancelled = false
  const cancel = () => {
    cancelled = true
  }
  window.addEventListener('wheel', cancel, { passive: true, once: true })
  window.addEventListener('touchstart', cancel, { passive: true, once: true })

  const cleanup = () => {
    window.removeEventListener('wheel', cancel)
    window.removeEventListener('touchstart', cancel)
  }

  const step = (now: number) => {
    if (cancelled) {
      cleanup()
      return
    }
    if (startTime === null) startTime = now
    const progress = Math.min((now - startTime) / dur, 1)
    window.scrollTo({ top: start + distance * easeInOutCubic(progress) })
    if (progress < 1) {
      requestAnimationFrame(step)
    } else {
      cleanup()
    }
  }
  requestAnimationFrame(step)
}
