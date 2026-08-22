import { memo, lazy, Suspense } from 'react'
import { useLocation } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import { useScrollLock } from '../hooks/useScrollLock'
import { useI18n } from '../i18n'

// Lazy-load the heavy Three.js scene (incl. GLTFLoader/DRACOLoader/OrbitControls/gsap)
// so its ~100KB+ of code lands in a /world chunk instead of the main bundle.
const MyRoomScene = lazy(() => import('../components/art/MyRoomScene'))

const Art = memo(() => {
  const { t } = useI18n()
  const location = useLocation()
  useScrollLock(location.pathname)

  // MyRoomScene renders its own progress loader once mounted; a transparent
  // fallback avoids a double flash between chunk-fetch and scene-init.
  return (
    <>
      <Seo routeKey="art" />
      {/* The room fills the screen and has nowhere to put a title, so the page
          shipped with two <h2>s and no <h1> — a heading order that starts at
          level 2 (WCAG 1.3.1). */}
      <h1 className="sr-only">{t('art.heading')}</h1>
      <Suspense fallback={<div className="my-room-scene" aria-hidden />}>
        <MyRoomScene />
      </Suspense>
    </>
  )
})

Art.displayName = 'Art'

export default Art
