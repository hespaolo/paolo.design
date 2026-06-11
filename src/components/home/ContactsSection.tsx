import { memo, useRef, useState, useEffect, forwardRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import Button from '../common/Button'
import { getMailtoUrl, CONTACT } from '../../config/contact'
import { useI18n } from '../../i18n'
import './ContactsSection.css'

const ContactsSection = memo(forwardRef<HTMLElement>((_props, ref) => {
  const { t } = useI18n()
  const internalRef = useRef<HTMLElement>(null)
  // Use external ref if provided, otherwise use internal ref
  const sectionRef = (ref && typeof ref !== 'function') ? ref : internalRef
  const [isVisible, setIsVisible] = useState(false)
  
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start']
  })

  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0])
  const scale = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0.95, 1, 1, 0.98])

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting)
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
  }, [])

  return (
    <section 
      ref={sectionRef as React.RefObject<HTMLElement>}
      className="contacts-section section-base"
      id="contacts-section"
      aria-labelledby="contacts-title"
    >
      <div className="contacts-container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="contacts-header section-header"
        >
          <h2 id="contacts-title" className="section-title">
            {t('home.contacts.title')}
          </h2>
          <p className="contacts-tagline section-subtitle">
            {t('home.contacts.tagline')}
          </p>
        </motion.div>

        <motion.div 
          className="contacts-buttons"
          style={{ opacity, scale }}
        >
          {/* Big Email Button - Primary CTA */}
          <motion.a
            href={getMailtoUrl()}
            className="contacts-button-link"
            initial={{ opacity: 0, y: 20 }}
            animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
          >
            <Button variant="primary" size="sm" showHighlight trackingLabel="contacts-email">
              <svg 
                width="22" 
                height="22" 
                viewBox="0 0 24 24" 
                fill="none" 
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M22 6L12 13L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>{t('common.cta.email')}</span>
            </Button>
          </motion.a>

          {/* Secondary buttons row */}
          <motion.div
            className="contacts-secondary-buttons"
            initial={{ opacity: 0, y: 20 }}
            animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.6, delay: 0.4, ease: 'easeOut' }}
          >
            {/* Circle Instagram Button */}
            <a
              href={CONTACT.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="contacts-button-link"
              aria-label="Instagram"
            >
              <Button variant="circle" size="sm" trackingLabel="contacts-instagram" aria-label="Instagram">
                <svg 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M16 11.37C16.1234 12.2022 15.9813 13.0522 15.5938 13.799C15.2063 14.5458 14.5932 15.1514 13.8416 15.5297C13.0901 15.9079 12.2385 16.0396 11.4078 15.9059C10.5771 15.7723 9.80976 15.3801 9.21484 14.7852C8.61992 14.1902 8.22768 13.4229 8.09402 12.5922C7.96035 11.7615 8.09202 10.9099 8.47028 10.1584C8.84854 9.40685 9.45414 8.79374 10.2009 8.40624C10.9477 8.01874 11.7977 7.87659 12.63 8C13.4789 8.12588 14.2649 8.52146 14.8717 9.1283C15.4785 9.73514 15.8741 10.5211 16 11.37Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor"/>
                </svg>
              </Button>
            </a>

            {/* Download CV Button */}
            <a
              href="/cv-download/CV-PaoloFrassato-ENG.pdf"
              download
              className="contacts-button-link"
            >
              <Button variant="outline-light" size="sm" trackingLabel="contacts-download-cv">
                <svg 
                  width="20"
                  height="20"
                  viewBox="0 0 24 24" 
                  fill="none" 
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M7 10L12 15L17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>{t('footer.misc.download_cv')}</span>
              </Button>
            </a>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}))

ContactsSection.displayName = 'ContactsSection'

export default ContactsSection
