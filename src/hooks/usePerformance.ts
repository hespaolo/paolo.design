import { useEffect, useRef } from 'react'

export const usePerformance = (enabled: boolean = import.meta.env.DEV) => {
  const frameCount = useRef(0)
  const lastTime = useRef(performance.now())
  const fps = useRef(0)
  const renderStart = useRef(0)

  useEffect(() => {
    if (!enabled) return

    const measurePerformance = () => {
      const now = performance.now()
      frameCount.current++

      if (now - lastTime.current >= 1000) {
        fps.current = Math.round((frameCount.current * 1000) / (now - lastTime.current))
        frameCount.current = 0
        lastTime.current = now
        
        // Check for performance issues
        // FPS monitoring (silent)
      }

      requestAnimationFrame(measurePerformance)
    }

    measurePerformance()
  }, [enabled])

  const startRender = () => {
    if (enabled) {
      renderStart.current = performance.now()
    }
  }

  const endRender = () => {
    if (enabled && renderStart.current > 0) {
      // Render time monitoring (silent)
      renderStart.current = 0
    }
  }

  return {
    startRender,
    endRender,
    fps: fps.current
  }
}
