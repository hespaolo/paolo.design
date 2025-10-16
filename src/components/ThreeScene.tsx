import { memo, useRef, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, AdaptiveDpr } from '@react-three/drei'
import { useWebGLContext } from '../hooks/useWebGLContext'
import { ScrollContext } from '../contexts/ScrollContext'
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

  // Debug positioning
  useEffect(() => {
    console.log('[ThreeScene] Rendered with:', {
      asBackground,
      position: asBackground ? 'fixed' : 'absolute',
      trackScroll,
      zIndex: asBackground ? 0 : 1
    })
  }, [asBackground, trackScroll])

  // Track scroll position for animations
  useEffect(() => {
    if (!trackScroll) return

    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const progress = docHeight > 0 ? scrollTop / docHeight : 0
      
      console.log('[ThreeScene] Scroll:', {
        scrollTop,
        docHeight,
        progress: (progress * 100).toFixed(2) + '%'
      })
      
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
      console.log('WebGL context restored')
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
    <div 
      ref={(el) => {
        if (el) {
          const style = window.getComputedStyle(el)
          console.log('[ThreeScene] Wrapper div computed:', {
            position: style.position,
            top: style.top,
            left: style.left,
            width: style.width,
            height: style.height,
            zIndex: style.zIndex,
            transform: style.transform
          })
        }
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
    >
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
          display: 'block',
          width: '100%',
          height: '100%',
        }}
        onPointerMissed={() => {}} // Prevent event bubbling issues
        onCreated={({ gl }) => {
          const canvas = gl.domElement
          const computedStyle = window.getComputedStyle(canvas)
          
          console.log('[ThreeScene] Canvas created')
          console.log('[ThreeScene] - Inline style position:', canvas.style.position)
          console.log('[ThreeScene] - Computed position:', computedStyle.position)
          console.log('[ThreeScene] - Computed top:', computedStyle.top)
          console.log('[ThreeScene] - Computed left:', computedStyle.left)
          console.log('[ThreeScene] - Computed width:', computedStyle.width)
          console.log('[ThreeScene] - Computed height:', computedStyle.height)
          console.log('[ThreeScene] - Computed z-index:', computedStyle.zIndex)
          console.log('[ThreeScene] - Computed transform:', computedStyle.transform)
          
          // Check parent chain for positioning context
          let parent = canvas.parentElement
          let level = 0
          while (parent && level < 5) {
            const parentStyle = window.getComputedStyle(parent)
            console.log(`[ThreeScene] Parent ${level} (${parent.tagName}):`, {
              position: parentStyle.position,
              transform: parentStyle.transform,
              willChange: parentStyle.willChange,
              filter: parentStyle.filter,
              perspective: parentStyle.perspective
            })
            parent = parent.parentElement
            level++
          }
          
          // Handle context loss more gracefully
          gl.domElement.addEventListener('webglcontextlost', (event) => {
            event.preventDefault()
            console.warn('WebGL context lost, attempting to restore...')
          }, { passive: false })
          
          gl.domElement.addEventListener('webglcontextrestored', () => {
            console.log('WebGL context restored')
            // Force a re-render when context is restored
            gl.resetState()
          }, { passive: true })
        }}
      >
        {/* Set scene background color */}
        <color attach="background" args={[backgroundColor]} />
        <AdaptiveDpr />
        <ScrollContext.Provider value={{ scrollProgress }}>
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
    </div>
  )

  if (asBackground) {
    return createPortal(content, document.body)
  }

  return content
})

ThreeScene.displayName = 'ThreeScene'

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
