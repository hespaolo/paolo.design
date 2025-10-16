import { createContext, useContext } from 'react'

interface ScrollContextValue {
  scrollProgress: number
}

export const ScrollContext = createContext<ScrollContextValue>({ scrollProgress: 0 })

export const useScroll = () => useContext(ScrollContext)
