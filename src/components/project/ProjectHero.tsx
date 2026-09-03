import { useRef } from 'react'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import LangLink from '../common/LangLink'
import Eyebrow from '../ui/Eyebrow'
import { getResponsiveImageProps } from '../../utils/imageVariants'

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
 * project's lead image settling (scale 1.12 → 1) as it enters view. Actions
 * live in the page's persistent bottom bar, not here.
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
  const imgRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: imgRef, offset: ['start end', 'start 35%'] })
  const scale = useTransform(scrollYProgress, [0, 1], [1.12, 1])
  const y = useTransform(scrollYProgress, [0, 1], [40, 0])

  return (
    <header className="pp-hero">
      <div className="pp-hero-inner">
        {/* Ask ScrollMemory (App.tsx) to put the home page back where it was
            when the project was opened, instead of landing on the hero. */}
        <LangLink to="/home" state={{ restoreScroll: true }} className="pp-back reveal">
          ← {t('project.back')}
        </LangLink>
        <div className="glow" aria-hidden="true" />
        <h1 className="reveal pp-mask" data-d="1">
          <span className="pp-mask-inner">{title}</span>
        </h1>
        {subtitle && (
          <p className="pp-lede reveal" data-d="2">
            {subtitle}
          </p>
        )}
        <div className="pp-metarow reveal" data-d="3">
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
        <div ref={imgRef} className="pp-heroimg reveal" data-d="4">
          <button type="button" className="pp-figure-btn" onClick={onOpenImage} aria-label={title}>
            <motion.img
              {...getResponsiveImageProps(image, { sizes: '(max-width: 860px) 100vw, 1200px' })}
              alt={title}
              decoding="async"
              fetchPriority="high"
              style={reduce ? undefined : { scale, y }}
            />
          </button>
        </div>
      )}
    </header>
  )
}

export default ProjectHero
