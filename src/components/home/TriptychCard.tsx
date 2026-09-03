import { forwardRef, memo, Fragment, useId, useMemo, useState, useCallback } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import Chip from '../ui/Chip'
import Eyebrow from '../ui/Eyebrow'
import ButtonLink from '../common/ButtonLink'
import { renderRichText } from '../../utils/renderRichText'
import { getMidVariantUrl, getResponsiveImageProps } from '../../utils/imageVariants'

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
  heading: string
  imageSrc: string
  imageAlt: string
  chips: string[]
  /** Body copy shown on the back face. Supports the **bold** / \n markup. */
  back: string
  /** Accessible name for the flip control, already interpolated. */
  openLabel: string
  /** Label of the button that flips the card back to the front. */
  backLabel: string
  /** Label of the link to the full story on /about. */
  moreLabel: string
}

/**
 * One of the three sides. Tapping the front flips the card to a back face that
 * carries the proof behind the label — that copy is what turns the section from
 * decoration into something that says a thing.
 *
 * Both faces are always in the DOM (prerender and AI crawlers read the back
 * too); the hidden one is marked `inert` so it stays out of the tab order and
 * off screen readers.
 */
const TriptychCard = memo(
  forwardRef<HTMLElement, TriptychCardProps>(function TriptychCard(
    { variant, heading, imageSrc, imageAlt, chips, back, openLabel, backLabel, moreLabel },
    ref,
  ) {
    const reduced = useReducedMotion()
    const [flipped, setFlipped] = useState(false)
    const backId = useId()
    const tilt = reduced ? 0 : TILTS[variant]
    const headingLines = heading.split('\n')
    // The << >> markers pick out the part the front sets in the script face.
    // The back label is plain text, so they have to come off — otherwise it
    // reads literally as "<<STORY>>TELLER".
    const plainHeading = heading.replace(/<<|>>/g, '').split('\n').join(' ')

    const toggle = useCallback(() => setFlipped(v => !v), [])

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
        data-flipped={flipped}
        variants={variants}
        whileHover={
          reduced || flipped
            ? undefined
            : {
                rotate: 0,
                y: -6,
                transition: { duration: 0.28, ease: [0.2, 0.7, 0.2, 1] as const },
              }
        }
      >
        <div className="triptych-card-inner">
          {/* The whole front is the control: a small "info" affordance would be
              a 24px target on a 300px card people already want to touch. */}
          <button
            type="button"
            className="triptych-card-face triptych-card-face--front"
            aria-expanded={flipped}
            aria-controls={backId}
            aria-label={openLabel}
            onClick={toggle}
            inert={flipped || undefined}
          >
            {/* Inside the front face, not beside it: on hover this photo fills the
                card, and the flip has to carry it away with the rest of the
                front. Left as a sibling it stayed put while the face rotated,
                so mid-flip you saw it through the back copy. */}
            <div
              className="triptych-card-cover"
              /* The 1200px sibling, not the source: a background-image takes no
                 srcset, so this decorative layer was pulling the full portrait
                 on every phone for a card at most 380px wide. */
              style={{ backgroundImage: `url(${getMidVariantUrl(imageSrc)})` }}
              aria-hidden="true"
            />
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
                /* Was a bare src: a 390px phone pulled the full 249KB portrait
                   for a card 84vw wide. The -mobile variants are 600px. */
                {...getResponsiveImageProps(imageSrc, { sizes: '(max-width: 1023px) 84vw, 380px' })}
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
          </button>

          {/* Tapping anywhere on the back flips it, the same way tapping
              anywhere on the front opened it. No role/tabIndex here on purpose:
              this is a redundant pointer shortcut, and the "back" button below
              is the real keyboard-reachable control for the same action. */}
          <div
            className="triptych-card-face triptych-card-face--back"
            id={backId}
            inert={!flipped || undefined}
            onClick={toggle}
          >
            {/* Flipped, the front label is gone: without this you can swipe to
                another card and not know which side you're reading. The close
                sits on the same line: tapping the card flips it back too, but a
                keyboard has no card to tap, and the front face is inert while
                the back is showing. */}
            <div className="triptych-card-back-head">
              <Eyebrow variant="meta" className="triptych-card-back-label">
                {plainHeading}
              </Eyebrow>
              <button
                type="button"
                className="triptych-card-back-close tap-44"
                onClick={event => {
                  event.stopPropagation()
                  toggle()
                }}
                aria-label={backLabel}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M6 6 18 18M18 6 6 18" />
                </svg>
              </button>
            </div>
            <p className="triptych-card-back-copy">{renderRichText(back)}</p>
            {/* The link does its own thing: stop the click here so it does not
                also bubble up and flip the card underneath. */}
            <div className="triptych-card-back-actions" onClick={e => e.stopPropagation()}>
              <ButtonLink
                to="/about"
                variant="ghost"
                className="triptych-card-back-cta"
                trackingLabel="triptych-about"
              >
                {moreLabel}
              </ButtonLink>
            </div>
          </div>
        </div>
      </motion.article>
    )
  }),
)

TriptychCard.displayName = 'TriptychCard'

export default TriptychCard
