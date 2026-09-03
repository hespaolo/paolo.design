import { memo, useRef, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useI18n } from '../../i18n'
import { renderRichText } from '../../utils/renderRichText'
import ButtonLink from '../common/ButtonLink'
import './ArtSection.css'

const ArtSection = memo(() => {
  const { t } = useI18n()
  const sectionRef = useRef<HTMLElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [hasAnimated, setHasAnimated] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting)
        if (entry.isIntersecting && !hasAnimated) {
          setHasAnimated(true)
        }
      },
      { threshold: 0.1 },
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => {
      if (sectionRef.current) {
        observer.unobserve(sectionRef.current)
      }
    }
  }, [hasAnimated])

  return (
    <section
      ref={sectionRef}
      className="art-section section-base"
      id="art-section"
      aria-labelledby="art-title"
    >
      <div className="art-container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="art-header section-header"
        >
          <h2 id="art-title" className="section-title">
            <span className="art-title-line">{t('home.art.title').split('\n')[0]}</span>
            <span className="art-title-line art-title-line--graphic">
              {t('home.art.title').split('\n')[1]}
              <img
                src="/contemporary/contemporary-text.svg"
                alt="contemporary"
                className="art-title-graphic"
              />
            </span>
          </h2>
          <p className="art-subtitle section-subtitle">{renderRichText(t('home.art.subtitle'))}</p>
          {/* The offset lives on a wrapper: on the anchor itself it pushed the
              capsule down inside .btn-wrap while the halo stayed put. */}
          <div className="art-cta-link">
            <ButtonLink
              to="/art"
              variant="primary"
              size="md"
              showHighlight
              aria-label={t('home.art.cta')}
            >
              {t('home.art.cta')}
            </ButtonLink>
          </div>
        </motion.div>
      </div>
    </section>
  )
})

ArtSection.displayName = 'ArtSection'

export default ArtSection
