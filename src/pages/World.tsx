import { memo, lazy, Suspense } from 'react'
import { useLocation } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import { useScrollLock } from '../hooks/useScrollLock'

// Lazy-load the heavy Three.js scene (incl. GLTFLoader/DRACOLoader/OrbitControls/gsap)
// so its ~100KB+ of code lands in a /world chunk instead of the main bundle.
const MyRoomScene = lazy(() => import('../components/world/MyRoomScene'))

const World = memo(() => {
  const location = useLocation()
  useScrollLock(location.pathname)

  // MyRoomScene renders its own progress loader once mounted; a transparent
  // fallback avoids a double flash between chunk-fetch and scene-init.
  return (
    <>
      <Seo routeKey="world" />
      <Suspense fallback={<div className="my-room-scene" aria-hidden />}>
        <MyRoomScene />
      </Suspense>
    </>
  )
})

World.displayName = 'World'

export default World
