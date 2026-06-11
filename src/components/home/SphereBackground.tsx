import { memo } from 'react'
import ThreeScene from './ThreeScene'
import PaoloSfera from './PaoloSfera'

/**
 * The fixed 3D sphere background used by Home and Contemporary.
 * Kept in its own module so the three.js / @react-three chunks load
 * lazily after first paint instead of on the critical path.
 */
const SphereBackground = memo(({ choreograph = false }: { choreograph?: boolean }) => (
  <ThreeScene enableZoom={false} backgroundColor="hsl(48, 26%, 96%)" asBackground trackScroll choreograph={choreograph}>
    <PaoloSfera imageSrc="/bono.webp" />
  </ThreeScene>
))

SphereBackground.displayName = 'SphereBackground'

export default SphereBackground
