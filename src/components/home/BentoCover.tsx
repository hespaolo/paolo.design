import { memo, useRef } from 'react'
import type { CSSProperties } from 'react'
import { getResponsiveImageProps } from '../../utils/imageVariants'
import { fitsFrame } from '../../utils/imageRatio'
import { useFrameRatio } from '../../hooks/useFrameRatio'
import MediaBackdrop from '../common/MediaBackdrop'
import './BentoCover.css'

/* Cross-fading cover for the bento cards.

   One <img> per photo, stacked, only the active one at opacity 1. The fade is
   a CSS `transition: opacity`, so it composites on the GPU and costs nothing
   per frame — deliberate, after the iOS Safari smoothness work: no rAF loop,
   no JS-driven animation, and a single timer for the whole grid lives in
   ProjectsSection.

   No mid-fade dip: the outgoing photo stays fully opaque underneath (`is-prev`,
   z-index 1) while the incoming one fades in on top (`is-active`, z-index 2).
   A plain two-way crossfade would show the card background at 50%.

   The cards come in several shapes (a wide strip, a tall block, a square), so a
   photo far from its card's shape is shown whole over its own blur instead of
   being cut down to a slice: see fitsFrame(). */

/** Three photos read as "alive" and keep the grid at 21 files instead of 28+. */
export const MAX_COVER_LAYERS = 3

type BentoCoverProps = {
  /** Full project image list — trimmed to MAX_COVER_LAYERS here. */
  images: string[]
  /** Shared counter from the grid's single timer. */
  tick: number
  /** Grid position: shifts which photo is up and when this card fades. */
  cardIndex: number
  /** ms of stagger per card, so the grid never blinks all at once. */
  staggerMs: number
}

const BentoCover = memo(({ images, tick, cardIndex, staggerMs }: BentoCoverProps) => {
  const layers = images.slice(0, MAX_COVER_LAYERS)
  const count = layers.length
  const active = count > 0 ? (tick + cardIndex) % count : 0
  // Deterministic, so the layer being covered can be held opaque without state.
  const prev = count > 0 ? (tick - 1 + cardIndex + count) % count : 0
  const ref = useRef<HTMLDivElement>(null)
  const frameRatio = useFrameRatio(ref)

  return (
    <div
      ref={ref}
      className="bento-cover"
      style={{ '--bento-cover-delay': `${cardIndex * staggerMs}ms` } as CSSProperties}
    >
      {layers.map((url, i) => {
        const contained = !fitsFrame(url, frameRatio)
        return (
          <span
            key={url}
            className={`bento-cover-layer${contained ? ' is-contained' : ''}${
              i === active ? ' is-active' : i === prev && count > 1 ? ' is-prev' : ''
            }`}
          >
            {contained && <MediaBackdrop src={url} />}
            <img
              {...getResponsiveImageProps(url, { sizes: '(max-width: 768px) 90vw, 400px' })}
              /* Decorative: the card's link already carries the project title. */
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </span>
        )
      })}
    </div>
  )
})

BentoCover.displayName = 'BentoCover'

export default BentoCover
