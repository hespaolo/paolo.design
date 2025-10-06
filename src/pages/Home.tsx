import { memo } from 'react'
import { Text } from '@react-three/drei'
import ThreeScene from '../components/ThreeScene'

const Scene = memo(() => {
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
        material-toneMapped={false}
      >
        PAOLO.DESIGN
      </Text>
    </>
  )
})

Scene.displayName = 'Scene'

const Home = memo(() => {
  return (
    <ThreeScene enableZoom={false}>
      <Scene />
    </ThreeScene>
  )
})

Home.displayName = 'Home'

export default Home
