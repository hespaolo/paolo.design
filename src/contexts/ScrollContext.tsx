import { createContext, useContext } from 'react'
import type { MutableRefObject } from 'react'

/**
 * Scroll progress is shared as a mutable ref so per-frame consumers
 * (useFrame loops) can read it without any React re-renders on scroll.
 */
interface ScrollContextValue {
  progressRef: MutableRefObject<number>
}

export const ScrollContext = createContext<ScrollContextValue>({ progressRef: { current: 0 } })

export const useScroll = () => useContext(ScrollContext)
