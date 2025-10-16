import { memo } from 'react'
import { Text } from '@react-three/drei'
import ThreeScene from '../components/ThreeScene'
import PortraitSphere from '../components/PortraitSphere'

const Scene = memo(() => {
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} />
      <Text
        position={[0, 0, 0]}
        fontSize={2}
        color="#2c2c2c"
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
    <ThreeScene enableZoom={false} backgroundColor="hsl(48, 26%, 96%)" asBackground>
      <PortraitSphere imageSrc="src/assets/bono.jpg" />
      <Scene />
    </ThreeScene>
  )
})

Home.displayName = 'Home'

export default Home
