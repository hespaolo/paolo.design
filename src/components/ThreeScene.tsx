import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { ReactNode } from 'react'

interface ThreeSceneProps {
  children: ReactNode
  enableZoom?: boolean
  cameraPosition?: [number, number, number]
  fov?: number
}

export default function ThreeScene({ 
  children, 
  enableZoom = false, 
  cameraPosition = [0, 0, 5],
  fov = 60 
}: ThreeSceneProps) {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#000' }}>
      <Canvas camera={{ position: cameraPosition, fov }}>
        {children}
        <OrbitControls enableZoom={enableZoom} />
      </Canvas>
    </div>
  )
}
