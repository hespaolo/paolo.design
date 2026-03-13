import { memo, useRef, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useI18n } from '../../i18n'
import Button from '../common/Button'
import LangLink from '../common/LangLink'
import './HobbiesSection.css'

const HobbiesSection = memo(() => {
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
      className="hobbies-section section-base"
      id="hobbies-section"
      aria-labelledby="hobbies-title"
    >
      <div className="hobbies-container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="hobbies-header section-header"
        >
          

          <h2 id="hobbies-title" className="section-title">
            {t('home.hobbies.title')}
          </h2>
          <p className="hobbies-subtitle section-subtitle">
            {t('home.hobbies.subtitle')}
          </p>
          <LangLink to="/world" className="hobbies-cta-link" aria-label={t('home.hobbies.cta')}>
            <Button variant="primary" size="md" showHighlight>
              {t('home.hobbies.cta')}
            </Button>
          </LangLink>
          <p className="hobbies-disclaimer">
            {t('home.hobbies.disclaimer')}
          </p>
        </motion.div>
      </div>
    </section>
  )
})

HobbiesSection.displayName = 'HobbiesSection'

export default HobbiesSection
