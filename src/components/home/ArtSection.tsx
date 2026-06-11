import { memo, useRef, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useI18n } from '../../i18n'
import { renderRichText } from '../../utils/renderRichText'
import Button from '../common/Button'
import LangLink from '../common/LangLink'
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
      { threshold: 0.1 }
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
          <p className="art-subtitle section-subtitle">
            {renderRichText(t('home.art.subtitle'))}
          </p>
          <LangLink to="/world" className="art-cta-link" aria-label={t('home.art.cta')}>
            <Button variant="primary" size="md" showHighlight>
              {t('home.art.cta')}
            </Button>
          </LangLink>
          <p className="art-disclaimer">
            {t('home.art.disclaimer')}
          </p>
        </motion.div>
      </div>
    </section>
  )
})

ArtSection.displayName = 'ArtSection'

export default ArtSection
