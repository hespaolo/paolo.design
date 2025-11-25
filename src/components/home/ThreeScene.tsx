import { memo, useRef, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { OrbitControls, AdaptiveDpr } from '@react-three/drei'
import { useWebGLContext } from '../../hooks/useWebGLContext'
import { ScrollContext, useScroll } from '../../contexts/ScrollContext'
import type { ReactNode } from 'react'

interface ThreeSceneProps {
  children: ReactNode
  enableZoom?: boolean
  cameraPosition?: [number, number, number]
  fov?: number
  backgroundColor?: string
  asBackground?: boolean
  trackScroll?: boolean
}

const ThreeScene = memo(({ 
  children, 
  enableZoom = false, 
  cameraPosition = [0, 0, 5],
  fov = 60,
  backgroundColor = '#000',
  asBackground = false,
  trackScroll = false
}: ThreeSceneProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isContextLost, setIsContextLost] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const { restoreContext } = useWebGLContext(canvasRef)

  // Track scroll position for animations
  useEffect(() => {
    if (!trackScroll) return

    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const progress = docHeight > 0 ? scrollTop / docHeight : 0
      
      setScrollProgress(progress)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll() // Initial call

    return () => window.removeEventListener('scroll', handleScroll)
  }, [trackScroll])

  useEffect(() => {
    const handleContextLost = (event: Event) => {
      event.preventDefault()
      setIsContextLost(true)
      console.warn('WebGL context lost, attempting to restore...')
    }

    const handleContextRestored = () => {
      setIsContextLost(false)
    }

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
  }, [])

  // Show fallback when context is lost
  if (isContextLost) {
    return (
      <div style={{ 
        width: '100vw', 
        height: '100vh', 
        background: backgroundColor,
        position: asBackground ? 'fixed' : 'absolute',
        top: 0,
        left: 0,
        zIndex: asBackground ? 0 : 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: backgroundColor === '#000' ? 'white' : '#2c2c2c',
        fontSize: '18px'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: 'var(--stroke)',
            borderTop: '3px solid white',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 1rem'
          }} />
          <p>Restoring 3D scene...</p>
          <button 
            onClick={restoreContext}
            style={{
              marginTop: '1rem',
              padding: '0.5rem 1rem',
              background: 'rgba(255,255,255,0.1)',
              border: 'var(--stroke)',
              borderRadius: '4px',
              color: 'white',
              cursor: 'pointer'
            }}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const content = (
   
      <Canvas 
        ref={canvasRef}
        camera={{ position: cameraPosition, fov }}
        dpr={[1, 2]} // Limit device pixel ratio for better performance
        performance={{ min: 0.5 }} // Enable performance monitoring
        gl={{ 
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          // Removed preserveDrawingBuffer for better performance
          failIfMajorPerformanceCaveat: false // Don't fail if performance is poor
        }}
        style={{
          position: asBackground ? 'fixed' : 'absolute',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: asBackground ? 0 : 1,
        pointerEvents: asBackground ? 'none' : 'auto',
        }}
        onPointerMissed={() => {}} // Prevent event bubbling issues
        onCreated={({ gl }) => {
          // Handle context loss more gracefully
          gl.domElement.addEventListener('webglcontextlost', (event) => {
            event.preventDefault()
            console.warn('WebGL context lost, attempting to restore...')
          }, { passive: false })
          
          gl.domElement.addEventListener('webglcontextrestored', () => {
            // Force a re-render when context is restored
            gl.resetState()
          }, { passive: true })
        }}
      >
        {/* Set scene background color */}
        <color attach="background" args={[backgroundColor]} />
        <AdaptiveDpr />
        <ScrollContext.Provider value={{ scrollProgress }}>
          {trackScroll && <ScrollCameraController />}
          {children}
        </ScrollContext.Provider>
        {enableZoom && (
          <OrbitControls 
            enableZoom={true}
            enableDamping={true}
            dampingFactor={0.05}
            enablePan={false}
            enableRotate={true}
            makeDefault={false}
            touches={{
              ONE: 1,
              TWO: 2
            }}
          />
        )}
      </Canvas>
  )

  if (asBackground) {
    return createPortal(content, document.body)
  }

  return content
})

ThreeScene.displayName = 'ThreeScene'

// Component to handle camera zoom out based on scroll
const ScrollCameraController = memo(() => {
  const { camera } = useThree()
  const { scrollProgress } = useScroll()
  const initialZRef = useRef<number | null>(null)
  const prevScrollProgressRef = useRef<number>(0)
  const easedProgressRef = useRef<number>(0)
  const initialFovRef = useRef<number | null>(null)
  
  // Store initial camera Z position and FOV on first frame
  useEffect(() => {
    if (initialZRef.current === null) {
      initialZRef.current = camera.position.z
    }
    if (initialFovRef.current === null && 'fov' in camera && typeof camera.fov === 'number') {
      initialFovRef.current = camera.fov
    }
  }, [camera])
  
  // Final camera position (far away - making sphere look small and distant)
  const finalZ = 200
  
  useFrame(() => {
    // Initialize refs if needed
    if (initialZRef.current === null) {
      initialZRef.current = camera.position.z
    }
    if (initialFovRef.current === null && 'fov' in camera && typeof camera.fov === 'number') {
      initialFovRef.current = camera.fov
    }
    
    // Early return if scroll hasn't changed and we're at initial position
    if (scrollProgress === prevScrollProgressRef.current && 
        scrollProgress === 0 && 
        camera.position.z === initialZRef.current) {
      return
    }
    
    // Only recalculate eased progress if scroll changed
    if (scrollProgress !== prevScrollProgressRef.current) {
      // Smoothly interpolate camera Z position based on scroll progress
      // Using easeOutCubic for smooth deceleration
      easedProgressRef.current = 1 - Math.pow(1 - scrollProgress, 3)
      prevScrollProgressRef.current = scrollProgress
    }
    
    const initialZ = initialZRef.current
    const easedProgress = easedProgressRef.current
    
    // Update camera position
    camera.position.z = initialZ + (finalZ - initialZ) * easedProgress
    
    // Optionally adjust FOV to make it feel more distant
    if ('fov' in camera && typeof camera.fov === 'number' && initialFovRef.current !== null) {
      // Slightly reduce FOV as we zoom out for a more telephoto/distant feel
      const initialFov = initialFovRef.current
      camera.fov = initialFov - (easedProgress * 25) // From initial to 35 degrees
      camera.updateProjectionMatrix()
    }
  })
  
  return null
})

ScrollCameraController.displayName = 'ScrollCameraController'

export default ThreeScene

export const HomeThreeScene = memo(({ children }: { children: ReactNode }) => {
  return (
    <ThreeScene enableZoom={false} backgroundColor="hsl(48, 26%, 96%)">
      {children}
    </ThreeScene>
  )
})

HomeThreeScene.displayName = 'HomeThreeScene'

export const WorldThreeScene = memo(({ children }: { children: ReactNode }) => {
  return (
    <ThreeScene enableZoom={true} cameraPosition={[5, 5, 5]} fov={60}>
      {children}
    </ThreeScene>
  )
})

WorldThreeScene.displayName = 'WorldThreeScene'
