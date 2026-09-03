import { memo } from 'react'
import ThreeScene from './ThreeScene'
import PaoloSfera from './PaoloSfera'
import './SphereBackground.css'

interface SphereBackgroundProps {
  /**
   * Height of the stage the sphere sticks inside. The canvas is pinned to the
   * top of the viewport while the stage scrolls past, then leaves with it.
   * Home uses a few viewports (the sphere has faded out long before), the
   * hero-only Contemporary page uses `100%` of the page.
   */
  stageHeight?: string
}

/**
 * The 3D sphere behind the hero on Home and Contemporary.
 *
 * Sticky inside an absolute stage, not `position: fixed`. A fixed layer that
 * touches the viewport edge is one Safari on iOS extends under its own bars,
 * in front of the page: with the bottom toolbar out, the strip beneath it
 * showed the canvas' cream instead of whatever section was passing under the
 * glass, so the home read as cut off at the toolbar while every other page
 * ran underneath it. A sticky element is scrolling content, so it gets the
 * same treatment as the rest of the page, and the compositor stops carrying a
 * full-screen WebGL layer under the whole scroll: the stage ends, the layer
 * goes with it.
 *
 * The texture ships already desaturated. It used to be a colour photo greyed by
 * `body.home-page canvas { filter: grayscale(1) }`, which made Safari run a
 * full-screen GPU filter pass over an always-animating canvas on every frame.
 * `bono.webp` stays in colour: matchItems.json uses it as a project image.
 * Kept in its own module so the three.js / @react-three chunks load
 * lazily after first paint instead of on the critical path.
 */
const SphereBackground = memo(({ stageHeight = '220svh' }: SphereBackgroundProps) => (
  <div className="sphere-stage" style={{ height: stageHeight }} aria-hidden="true">
    <div className="sphere-stage__sticky">
      <ThreeScene
        enableZoom={false}
        backgroundColor="var(--dt-color-home-white)"
        asBackground
        trackScroll
      >
        <PaoloSfera imageSrc="/bono-grey.webp" />
      </ThreeScene>
    </div>
  </div>
))

SphereBackground.displayName = 'SphereBackground'

export default SphereBackground
