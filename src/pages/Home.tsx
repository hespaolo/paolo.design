import { memo, lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useI18n } from '../i18n'
import { motion } from 'framer-motion'
import Button from '../components/common/Button'
import LangLink from '../components/common/LangLink'
import HomeBottomBar from '../components/home/HomeBottomBar'
import WhoAmISection from '../components/home/WhoAmISection'
import ProjectsSection from '../components/home/ProjectsSection'
import ContactsSection from '../components/home/ContactsSection'
import ArtSection from '../components/home/ArtSection'
import Footer from '../components/home/Footer'
import Seo from '../components/seo/Seo'
import tokens from '../utils/designTokens'
import './Home.css'

// Loads three.js off the critical path: the page paints first, the sphere
// fades in once its chunk arrives (page bg matches the scene bg, no flash).
const SphereBackground = lazy(() => import('../components/home/SphereBackground'))

const Home = memo(() => {
  const { t } = useI18n()
  const [isFooterVisible, setIsFooterVisible] = useState(false)
  
  useEffect(() => {
    document.body.classList.add('home-page')
    return () => {
      document.body.classList.remove('home-page')
    }
  }, [])

  // Detect when Footer enters viewport to hide bottom bar
  useEffect(() => {
    const footerObserver = new IntersectionObserver(
      ([entry]) => {
        setIsFooterVisible(entry.isIntersecting)
      },
      { 
        threshold: 0.1,
        rootMargin: '0px 0px 0px 0px'
      }
    )

    const timeoutId = setTimeout(() => {
      const footer = document.querySelector('.footer')
      if (footer) {
        footerObserver.observe(footer)
      }
    }, 200)

    return () => {
      clearTimeout(timeoutId)
      const footer = document.querySelector('.footer')
      if (footer) {
        footerObserver.unobserve(footer)
      }
    }
  }, [])

  const scrollToContacts = useCallback(() => {
    const el = document.getElementById('contacts-section')
    if (!el) return
    const offset = 80 // navbar height
    const target = Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - offset)

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      window.scrollTo({ top: target })
      return
    }

    const start = window.pageYOffset
    const distance = target - start
    if (distance === 0) return

    const duration = 1400 // ms — long, slow glide
    // easeInOutCubic: gentle acceleration in, gentle deceleration out
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

    let startTime: number | null = null
    let cancelled = false

    // Let the user interrupt the animation by scrolling themselves.
    const cancel = () => { cancelled = true }
    window.addEventListener('wheel', cancel, { passive: true, once: true })
    window.addEventListener('touchstart', cancel, { passive: true, once: true })

    const step = (now: number) => {
      if (cancelled) {
        window.removeEventListener('wheel', cancel)
        window.removeEventListener('touchstart', cancel)
        return
      }
      if (startTime === null) startTime = now
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      window.scrollTo({ top: start + distance * ease(progress) })
      if (progress < 1) {
        requestAnimationFrame(step)
      } else {
        window.removeEventListener('wheel', cancel)
        window.removeEventListener('touchstart', cancel)
      }
    }
    requestAnimationFrame(step)
  }, [])

  return (
    <div className="home-page">
      <Seo routeKey="home" />
      <Suspense fallback={null}>
        <SphereBackground />
      </Suspense>

      <div className="home-overlay">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="home-overlay-inner"
        >
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.7, ease: 'easeOut' }}
            className="home-title"
          >
            PAOLO.<br className="home-title-br" />
            DESIGN
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.7, ease: 'easeOut' }}
            className="home-byline"
          >
            BY PAOLO FRASSATO
          </motion.p>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.7, ease: 'easeOut' }}
            className="home-subtitle"
          >
            {t('home.tagline.prefix')}
            <motion.strong
              style={{ fontWeight: tokens.typography.fontWeight.extrabold }}
              initial={{ scale: 0.96 }}
              animate={{ scale: 1 }}
              transition={{
                delay: 0.9,
                duration: 0.6,
                ease: 'easeOut',
              }}
            >
              {t('home.tagline.bold')}.
            </motion.strong>
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.7, ease: 'easeOut' }}
            className="hero-cta-group"
          >
            <LangLink to="/match" aria-label={t('home.cta_match')} style={{ textDecoration: 'none', display: 'inline-block' }}>
              <Button showHighlight variant="match">{t('home.cta_match')}</Button>
            </LangLink>
            <Button variant="outline-light" aria-label={t('home.cta_contact')} onClick={scrollToContacts}>
              {t('home.cta_contact')}
            </Button>
          </motion.div>
        </motion.div>
      </div>
      <HomeBottomBar 
        leftText={t('home.scroll_hint')}
        buttonLabel={t('home.cta_match')}
        buttonTo="/match"
        buttonHighlight
        buttonVariant="match"
        showLeftText={true}
        isVisible={!isFooterVisible}
      />
      <WhoAmISection />
      <ProjectsSection />
      <ContactsSection />
      <ArtSection />
      <Footer />
    </div>
  )
})

Home.displayName = 'Home'

export default Home
