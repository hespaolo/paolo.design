import { useEffect, useRef, useState } from 'react'

interface UseHideOnScrollOptions {
  disabled?: boolean
  paused?: boolean
  threshold?: number
}

export function useHideOnScroll({
  disabled = false,
  paused = false,
  threshold = 4,
}: UseHideOnScrollOptions = {}) {
  const [hidden, setHidden] = useState(false)
  const lastYRef = useRef(0)
  const tickingRef = useRef(false)

  useEffect(() => {
    if (disabled) {
      setHidden(false)
      lastYRef.current = window.scrollY || document.documentElement.scrollTop
      return
    }

    const onScroll = () => {
      if (paused || tickingRef.current) {
        return
      }

      tickingRef.current = true
      const currentY = window.scrollY || document.documentElement.scrollTop
      const previousY = lastYRef.current

      requestAnimationFrame(() => {
        if (currentY > previousY + threshold) {
          setHidden(true)
        } else if (currentY < previousY - threshold) {
          setHidden(false)
        }

        lastYRef.current = currentY
        tickingRef.current = false
      })
    }

    lastYRef.current = window.scrollY || document.documentElement.scrollTop
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      tickingRef.current = false
      window.removeEventListener('scroll', onScroll)
    }
  }, [disabled, paused, threshold])

  useEffect(() => {
    if (paused) {
      setHidden(false)
    }
  }, [paused])

  return hidden
}
