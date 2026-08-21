import { memo } from 'react'
import ThreeScene from './ThreeScene'
import PaoloSfera from './PaoloSfera'

/**
 * The fixed 3D sphere background used by Home and Contemporary.
 *
 * The texture ships already desaturated. It used to be a colour photo greyed by
 * `body.home-page canvas { filter: grayscale(1) }`, which made Safari run a
 * full-screen GPU filter pass over an always-animating canvas on every frame.
 * `bono.webp` stays in colour: matchItems.json uses it as a project image.
 * Kept in its own module so the three.js / @react-three chunks load
 * lazily after first paint instead of on the critical path.
 */
const SphereBackground = memo(() => (
  <ThreeScene enableZoom={false} backgroundColor="hsl(48, 26%, 96%)" asBackground trackScroll>
    <PaoloSfera imageSrc="/bono-grey.webp" />
  </ThreeScene>
))

SphereBackground.displayName = 'SphereBackground'

export default SphereBackground
