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
        color="#000000"
        anchorX="center"
        anchorY="middle"
        material-toneMapped={false}
        material-transparent={true}
        material-opacity={1}
      >
        do we match
      </Text>
    </>
  )
})

Scene.displayName = 'Scene'

const Match = memo(() => {
  return (
    <ThreeScene enableZoom={false} backgroundColor="#FFFFFF">
      <Scene />
    </ThreeScene>
  )
})

Match.displayName = 'Match'

export default Match
