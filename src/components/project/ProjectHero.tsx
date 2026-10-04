import { useState } from 'react'
import LangLink from '../common/LangLink'
import Eyebrow from '../ui/Eyebrow'
import { getMidVariantUrl, getResponsiveImageProps } from '../../utils/imageVariants'
import { imageRatio } from '../../utils/imageRatio'

/** Frame ratio of the lead image on desktop (16:10); phones use 4:5, see the CSS. */
const FRAME_RATIO = 16 / 10

export interface ProjectHeroProps {
  title: string
  subtitle?: string
  year: number
  category?: string | null
  context?: string
  client?: string | null
  teamSize?: number
  duration?: string
  /** Raw URL of the lead image, shown full-width under the title block. */
  image?: string
  onOpenImage?: () => void
  t: (key: string) => string
}

/**
 * Editorial hero: back link, masked display title, lede, meta row and the
 * project's lead image. The title rising out of its mask is the page's one
 * entrance; the image used to zoom with the scroll as well, which lagged
 * behind the finger on a phone.
 *
 * A cover close to the frame's shape fills it. One that is not (a phone
 * screenshot, a poster) is shown whole, over a blurred copy of itself, instead
 * of being cut down to its middle.
 */
const ProjectHero = ({
  title,
  subtitle,
  year,
  category,
  context,
  client,
  teamSize,
  duration,
  image,
  onOpenImage,
  t,
}: ProjectHeroProps) => {
  const [loaded, setLoaded] = useState(false)
  const ratio = image ? imageRatio(image) : undefined
  const fits = ratio === undefined || Math.abs(Math.log(ratio / FRAME_RATIO)) < 0.2

  return (
    <header className="pp-hero">
      <div className="pp-hero-inner">
        {/* Ask ScrollMemory (App.tsx) to put the home page back where it was
            when the project was opened, instead of landing on the hero. */}
        <LangLink to="/home" state={{ restoreScroll: true }} className="pp-back">
          ← {t('project.back')}
        </LangLink>
        <div className="glow" aria-hidden="true" />
        <h1 className="reveal pp-mask" data-d="1">
          <span className="pp-mask-inner">{title}</span>
        </h1>
        {subtitle && <p className="pp-lede">{subtitle}</p>}
        <div className="pp-metarow">
          {context && (
            <div>
              <Eyebrow variant="meta" className="pp-meta-k">
                {t('project.meta.context')}
              </Eyebrow>
              <p className="pp-meta-v">{t(`project.context.${context}`)}</p>
            </div>
          )}
          {client && (
            <div>
              <Eyebrow variant="meta" className="pp-meta-k">
                {t('project.meta.client')}
              </Eyebrow>
              <p className="pp-meta-v">{client}</p>
            </div>
          )}
          {teamSize != null && (
            <div>
              <Eyebrow variant="meta" className="pp-meta-k">
                {t('project.meta.team')}
              </Eyebrow>
              <p className="pp-meta-v">
                {teamSize <= 1
                  ? t('project.meta.team.solo')
                  : t('project.meta.team.value').replace('{n}', String(teamSize))}
              </p>
            </div>
          )}
          {duration && (
            <div>
              <Eyebrow variant="meta" className="pp-meta-k">
                {t('project.meta.duration')}
              </Eyebrow>
              <p className="pp-meta-v">{duration}</p>
            </div>
          )}
          <div>
            <Eyebrow variant="meta" className="pp-meta-k">
              {t('project.meta.year')}
            </Eyebrow>
            <p className="pp-meta-v">{year}</p>
          </div>
          {category && (
            <div>
              <Eyebrow variant="meta" className="pp-meta-k">
                {t('project.meta.category')}
              </Eyebrow>
              <p className="pp-meta-v">{category}</p>
            </div>
          )}
        </div>
      </div>

      {image && (
        <div className={`pp-heroimg${fits ? '' : ' is-contained'}`}>
          <button type="button" className="pp-figure-btn" onClick={onOpenImage} aria-label={title}>
            {!fits && (
              <span
                className="pp-heroimg-backdrop"
                aria-hidden="true"
                style={{ backgroundImage: `url("${encodeURI(getMidVariantUrl(image))}")` }}
              />
            )}
            <img
              {...getResponsiveImageProps(image, { sizes: '(max-width: 860px) 100vw, 1200px' })}
              alt={title}
              decoding="async"
              fetchPriority="high"
              className={loaded ? 'is-loaded' : undefined}
              onLoad={() => setLoaded(true)}
              ref={img => {
                if (img?.complete && img.naturalWidth > 0 && !loaded) setLoaded(true)
              }}
            />
          </button>
        </div>
      )}
    </header>
  )
}

export default ProjectHero
