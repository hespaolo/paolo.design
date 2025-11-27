import { useEffect, useRef, useCallback, useState } from 'react'

export const useWebGLContext = (canvasRef: React.RefObject<HTMLCanvasElement | null>) => {
  const [isContextLost, setIsContextLost] = useState(false)
  const restoreCallbackRef = useRef<(() => void) | null>(null)

  const handleContextLost = useCallback((event: Event) => {
    event.preventDefault()
    setIsContextLost(true)
    console.warn('WebGL context lost, attempting to restore...')
  }, [])

  const handleContextRestored = useCallback(() => {
    console.log('WebGL context restored, reinitializing scene...')
    setIsContextLost(false)
    if (restoreCallbackRef.current) {
      restoreCallbackRef.current()
    }
  }, [])

  const restoreContext = useCallback(() => {
    if (canvasRef.current) {
      // Force canvas to reinitialize
      const canvas = canvasRef.current
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
      if (gl) {
        // Reset WebGL state manually since resetState doesn't exist on all contexts
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        setIsContextLost(false)
      }
    }
  }, [canvasRef])

  const setRestoreCallback = useCallback((callback: () => void) => {
    restoreCallbackRef.current = callback
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas) {
      canvas.addEventListener('webglcontextlost', handleContextLost, { passive: false })
      canvas.addEventListener('webglcontextrestored', handleContextRestored, { passive: true })
    }

    return () => {
      if (canvas) {
        canvas.removeEventListener('webglcontextlost', handleContextLost)
        canvas.removeEventListener('webglcontextrestored', handleContextRestored)
      }
    }
  }, [canvasRef, handleContextLost, handleContextRestored])

  return {
    isContextLost,
    restoreContext,
    setRestoreCallback
  }
}
