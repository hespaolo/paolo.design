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
import { smoothScrollTo } from '../utils/smoothScroll'
import './Home.css'

// Loads three.js off the critical path: the page paints first, the sphere
// fades in once its chunk arrives (page bg matches the scene bg, no flash).
const SphereBackground = lazy(() => import('../components/home/SphereBackground'))

const Home = memo(() => {
  const { t } = useI18n()
  // The bottom bar (mobile/tablet only — hidden ≥1024px in CSS) shows only on the
  // hero, fading out as soon as the about section (.whoami-container) enters view.
  const [showBottomBar, setShowBottomBar] = useState(true)

  useEffect(() => {
    document.body.classList.add('home-page')
    return () => {
      document.body.classList.remove('home-page')
    }
  }, [])

  useEffect(() => {
    const trigger = document.querySelector('.whoami-container')
    if (!trigger) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Visible only while the about section is still below the viewport.
        // Hide once it enters; the `top > 0` guard keeps it hidden below it too.
        setShowBottomBar(!entry.isIntersecting && entry.boundingClientRect.top > 0)
      },
      { threshold: 0 },
    )
    observer.observe(trigger)
    return () => observer.disconnect()
  }, [])

  const scrollToContacts = useCallback(() => {
    const el = document.getElementById('contacts-section')
    if (!el) return
    const offset = 80 // navbar height
    const target = el.getBoundingClientRect().top + window.pageYOffset - offset
    smoothScrollTo(target, { duration: 1400 }) // long, slow glide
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
        isVisible={showBottomBar}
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
