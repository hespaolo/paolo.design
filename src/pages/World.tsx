import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'

function Scene() {
  return (
    <>
      {/* Basic Lighting */}
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      
      {/* Simple cube */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#4a90e2" />
      </mesh>
      
      {/* Simple sphere */}
      <mesh position={[2, 0, 0]}>
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial color="#ff6b6b" />
      </mesh>
      
      {/* Camera controls */}
      <OrbitControls />
    </>
  )
}

export default function World() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#000' }}>
      <h1 style={{ color: 'white', textAlign: 'center', paddingTop: '20px', position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 }}>My World</h1>
      <Canvas camera={{ position: [5, 5, 5], fov: 60 }}>
        <Scene />
      </Canvas>
    </div>
  )
}
