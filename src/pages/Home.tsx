import { Text } from '@react-three/drei'
import ThreeScene from '../components/ThreeScene'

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
        PAOLO.DESIGN
      </Text>
    </>
  )
}

export default function Home() {
  return (
    <ThreeScene enableZoom={false}>
      <Scene />
    </ThreeScene>
  )
}
