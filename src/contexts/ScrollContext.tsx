import { createContext, useContext } from 'react'
import type { MutableRefObject } from 'react'

/**
 * Scroll progress is shared as a mutable ref so per-frame consumers
 * (useFrame loops) can read it without any React re-renders on scroll.
 */

/** Scroll-driven stage directions for the home sphere (written by GSAP
    ScrollTrigger scrub tweens, read every frame inside the Canvas). */
export interface SphereChoreo {
  /** false → consumers fall back to the legacy fade-out behavior */
  active: boolean
  camZ: number
  x: number
  y: number
  scale: number
  opacity: number
}

export const createDefaultChoreo = (): SphereChoreo => ({
  active: false,
  camZ: 15,
  x: 0,
  y: 0,
  scale: 1,
  opacity: 1,
})

interface ScrollContextValue {
  progressRef: MutableRefObject<number>
  choreoRef: MutableRefObject<SphereChoreo>
}

export const ScrollContext = createContext<ScrollContextValue>({
  progressRef: { current: 0 },
  choreoRef: { current: createDefaultChoreo() },
})

export const useScroll = () => useContext(ScrollContext)
