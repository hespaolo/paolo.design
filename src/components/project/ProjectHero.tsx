import { useRef, type ReactNode } from 'react'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import LangLink from '../common/LangLink'
import Eyebrow from '../ui/Eyebrow'
import { getResponsiveImageProps } from '../../utils/imageVariants'

export interface ProjectHeroProps {
  title: string
  subtitle?: string
  role?: string
  year: number
  category?: string | null
  /** Raw URL of the lead image, shown full-width under the title block. */
  image?: string
  onOpenImage?: () => void
  /** Halo CTA, owned by the page (analytics + magnet live there). */
  cta: ReactNode
  t: (key: string) => string
}

/**
 * Editorial hero: back link, masked display title, lede, meta row, halo CTA
 * and the project's lead image settling (scale 1.12 → 1) as it enters view.
 */
const ProjectHero = ({ title, subtitle, role, year, category, image, onOpenImage, cta, t }: ProjectHeroProps) => {
  const imgRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: imgRef, offset: ['start end', 'start 35%'] })
  const scale = useTransform(scrollYProgress, [0, 1], [1.12, 1])
  const y = useTransform(scrollYProgress, [0, 1], [40, 0])

  return (
    <header className="pp-hero">
      <div className="pp-hero-inner">
        <LangLink to="/home" className="pp-back reveal">
          ← {t('project.back')}
        </LangLink>
        <div className="glow" aria-hidden="true" />
        <Eyebrow variant="meta" className="pp-hero-eyebrow reveal">
          {t('project.eyebrow')}{category ? ` · ${category}` : ''}
        </Eyebrow>
        <h1 className="reveal pp-mask" data-d="1">
          <span className="pp-mask-inner">{title}</span>
        </h1>
        {subtitle && <p className="pp-lede reveal" data-d="2">{subtitle}</p>}
        <div className="pp-metarow reveal" data-d="3">
          {role && (
            <div>
              <Eyebrow variant="meta" className="pp-meta-k">{t('match.expanded.section.role')}</Eyebrow>
              <p className="pp-meta-v">{role}</p>
            </div>
          )}
          <div>
            <Eyebrow variant="meta" className="pp-meta-k">{t('project.meta.year')}</Eyebrow>
            <p className="pp-meta-v">{year}</p>
          </div>
          {category && (
            <div>
              <Eyebrow variant="meta" className="pp-meta-k">{t('project.meta.category')}</Eyebrow>
              <p className="pp-meta-v">{category}</p>
            </div>
          )}
        </div>
        <div className="pp-hero-cta reveal" data-d="3">{cta}</div>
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
