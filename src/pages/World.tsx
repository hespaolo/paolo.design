import { memo } from 'react'
import MyRoomScene from '../components/world/MyRoomScene'

const World = memo(() => {
  return <MyRoomScene />
})

World.displayName = 'World'

export default World
