import { memo } from 'react'
import ThreeScene from '../components/ThreeScene'

const Scene = memo(() => {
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
        <sphereGeometry args={[0.5, 16, 16]} />
        <meshStandardMaterial color="#ff6b6b" />
      </mesh>
    </>
  )
})

Scene.displayName = 'Scene'

const World = memo(() => {
  return (
    <>
      <h1 style={{ 
        color: 'white', 
        textAlign: 'center', 
        paddingTop: '20px', 
        position: 'absolute', 
        top: 0, 
        left: 0, 
        right: 0, 
        zIndex: 10,
        margin: 0,
        fontSize: '2rem',
        fontWeight: 'bold'
      }}>
        My World
      </h1>
      <ThreeScene enableZoom={true} cameraPosition={[5, 5, 5]} fov={60}>
        <Scene />
      </ThreeScene>
    </>
  )
})

World.displayName = 'World'

export default World
