import { memo, useRef, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Color } from 'three'
import type { ReactNode } from 'react'

interface ThreeSceneProps {
  children: ReactNode
  enableZoom?: boolean
  cameraPosition?: [number, number, number]
  fov?: number
  backgroundColor?: string
}

const ThreeScene = memo(({ 
  children, 
  enableZoom = false, 
  cameraPosition = [0, 0, 5],
  fov = 60,
  backgroundColor = '#000'
}: ThreeSceneProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const handleContextLost = useCallback((event: Event) => {
    event.preventDefault()
    console.warn('WebGL context lost, attempting to restore...')
  }, [])

  const handleContextRestored = useCallback(() => {
    console.log('WebGL context restored')
  }, [])

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh', 
      background: backgroundColor,
      position: 'relative',
      zIndex: 1,
      marginTop: '0',
      transform: 'translateZ(0)',
      willChange: 'transform',
      contain: 'layout style paint',
      backfaceVisibility: 'hidden'
    }}>
      <Canvas 
        ref={canvasRef}
        camera={{ position: cameraPosition, fov }}
        dpr={[1, 2]}
        performance={{ min: 0.5 }}
        gl={{ 
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          preserveDrawingBuffer: true,
          failIfMajorPerformanceCaveat: false
        }}
        scene={{ background: new Color(backgroundColor) }}
        style={{ 
          display: 'block',
          width: '100%',
          height: '100%',
          pointerEvents: 'auto',
          transform: 'translateZ(0)',
          willChange: 'transform',
          contain: 'layout style paint',
          backfaceVisibility: 'hidden'
        }}
        onPointerMissed={() => {}}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', handleContextLost, { passive: false })
          gl.domElement.addEventListener('webglcontextrestored', handleContextRestored, { passive: true })
        }}
      >
        {children}
        <OrbitControls 
          enableZoom={enableZoom}
          enableDamping={true}
          dampingFactor={0.05}
          enablePan={false}
          enableRotate={enableZoom}
          makeDefault={false}
          touches={{
            ONE: enableZoom ? 1 : 0,
            TWO: enableZoom ? 2 : 0
          }}
        />
      </Canvas>
    </div>
  )
})

ThreeScene.displayName = 'ThreeScene'

export default ThreeScene
