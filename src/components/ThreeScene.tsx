import { memo, useRef, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, AdaptiveDpr } from '@react-three/drei'
import { useWebGLContext } from '../hooks/useWebGLContext'
import type { ReactNode } from 'react'

interface ThreeSceneProps {
  children: ReactNode
  enableZoom?: boolean
  cameraPosition?: [number, number, number]
  fov?: number
  backgroundColor?: string
  asBackground?: boolean
}

const ThreeScene = memo(({ 
  children, 
  enableZoom = false, 
  cameraPosition = [0, 0, 5],
  fov = 60,
  backgroundColor = '#000',
  asBackground = false
}: ThreeSceneProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isContextLost, setIsContextLost] = useState(false)
  const { restoreContext } = useWebGLContext(canvasRef)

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
        position: 'relative',
        zIndex: 1,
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

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh', 
      background: backgroundColor,
      position: asBackground ? 'fixed' : 'relative',
      inset: asBackground ? 0 : undefined,
      zIndex: asBackground ? 0 : 1,
      marginTop: '0'
    }}>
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
          pointerEvents: asBackground ? 'none' : 'auto'
        }}
        onPointerMissed={() => {}} // Prevent event bubbling issues
        onCreated={({ gl }) => {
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
        {children}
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
