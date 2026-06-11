import { forwardRef, memo, Fragment, useMemo } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import Eyebrow from '../ui/Eyebrow'
import Chip from '../ui/Chip'

export type TriptychVariant = 'designer' | 'nerd' | 'storyteller'

const TILTS: Record<TriptychVariant, number> = {
  designer: -2,
  nerd: 0,
  storyteller: 2,
}

function renderHeadingSegments(line: string) {
  const parts = line.split(/(<<[^>]+>>)/g)
  return parts.map((part, i) => {
    const match = part.match(/^<<(.+)>>$/)
    if (match) {
      return (
        <span key={i} className="triptych-card-heading-script">
          {match[1]}
        </span>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

export type TriptychCardProps = {
  variant: TriptychVariant
  eyebrow: string
  sideLabel: string
  heading: string
  imageSrc: string
  imageAlt: string
  chips: string[]
  /** Drop the resting tilt — used by the mobile pan gallery so cards sit square. */
  flat?: boolean
}

const TriptychCard = memo(
  forwardRef<HTMLElement, TriptychCardProps>(function TriptychCard(
    { variant, eyebrow, sideLabel, heading, imageSrc, imageAlt, chips, flat = false },
    ref,
  ) {
    const reduced = useReducedMotion()
    const tilt = reduced || flat ? 0 : TILTS[variant]
    const headingLines = heading.split('\n')

    const variants = useMemo(
      () => ({
        hidden: { opacity: 0, scale: reduced ? 1 : 0.94, rotate: 0 },
        visible: {
          opacity: 1,
          scale: 1,
          rotate: tilt,
          transition: { duration: 0.6, ease: [0.2, 0.7, 0.2, 1] as const },
        },
      }),
      [tilt, reduced],
    )

    return (
      <motion.article
        ref={ref as React.Ref<HTMLElement>}
        className="triptych-card"
        data-variant={variant}
        variants={variants}
        whileHover={
          reduced
            ? undefined
            : {
                rotate: 0,
                y: -6,
                transition: { duration: 0.28, ease: [0.2, 0.7, 0.2, 1] as const },
              }
        }
      >
        <Eyebrow as="div" variant="card" className="triptych-card-eyebrow">
          <span>{eyebrow}</span>
          <span>{sideLabel}</span>
        </Eyebrow>
        <h3 className="triptych-card-heading">
          {headingLines.map((line, i) => (
            <span key={i} className="triptych-card-heading-line">
              {renderHeadingSegments(line)}
            </span>
          ))}
        </h3>
        <div className="triptych-card-image-frame">
          <img
            className="triptych-card-image"
            src={imageSrc}
            alt={imageAlt}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
        </div>
        <div className="triptych-card-chips">
          {chips.map((chip, i) => (
            <Chip key={i} variant="card" className="triptych-card-chip">
              {chip}
            </Chip>
          ))}
        </div>
        <div
          className="triptych-card-cover"
          style={{ backgroundImage: `url(${imageSrc})` }}
          aria-hidden="true"
        />
      </motion.article>
    )
  }),
)

TriptychCard.displayName = 'TriptychCard'

export default TriptychCard
