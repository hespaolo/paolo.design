import { memo } from 'react'
import MyRoomScene from '../components/MyRoomScene'

const World = memo(() => {
  return <MyRoomScene />
})

World.displayName = 'World'

export default World
