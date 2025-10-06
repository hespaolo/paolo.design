import { Canvas } from '@react-three/fiber'
import { OrbitControls, Text } from '@react-three/drei'

function Scene() {
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} />
      <Text
        position={[0, 0, 0]}
        fontSize={2}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        do we match
      </Text>
      <OrbitControls enableZoom={false} />
    </>
  )
}

export default function Match() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#000' }}>
      <Canvas>
        <Scene />
      </Canvas>
    </div>
  )
}
