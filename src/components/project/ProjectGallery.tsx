import { useState } from 'react'
import { getResponsiveImageProps } from '../../utils/imageVariants'

export interface ProjectGalleryProps {
  /** Raw URLs — the full image set, not leftovers. */
  images: string[]
  /** One per image, same order: what each shows (see imageAlts in ProjectPage). */
  alts: string[]
  projectTitle: string
  onSelect: (index: number) => void
  t: (key: string) => string
}

/**
 * Full-bleed scroll-snap strip over the complete image set, with a "drag"
 * hint pill that fades out after the first scroll.
 */
const ProjectGallery = ({ images, alts, projectTitle, onSelect, t }: ProjectGalleryProps) => {
  const [scrolled, setScrolled] = useState(false)

  return (
    <section className="pp-gallery">
      <h2 className="reveal">{t('match.expanded.section.gallery')}</h2>
      <div className="pp-gallery-wrap">
        <div className="pp-gallery-row" onScroll={scrolled ? undefined : () => setScrolled(true)}>
          <div className="pp-gallery-track">
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                className="pp-shot"
                onClick={() => onSelect(i)}
                /* The visible label on the button is the two-digit tag below.
                   WCAG 2.5.3 wants the accessible name to contain it verbatim,
                   and "NOBS TATTOO CLUB 1" does not contain "01". */
                aria-label={`${projectTitle} ${String(i + 1).padStart(2, '0')}`}
              >
                <span className="tag">{String(i + 1).padStart(2, '0')}</span>
                <img
                  {...getResponsiveImageProps(src, { sizes: '(max-width: 860px) 80vw, 600px' })}
                  /* The button's aria-label already names the shot for assistive
                     tech, which ignores this alt; image search reads it. */
                  alt={alts[i] ?? ''}
                  loading="lazy"
                  decoding="async"
                />
              </button>
            ))}
          </div>
        </div>
        {images.length > 2 && (
          <span className={`pp-drag-hint${scrolled ? ' is-hidden' : ''}`} aria-hidden="true">
            {t('project.gallery.drag')}
          </span>
        )}
      </div>
    </section>
  )
}

export default ProjectGallery
