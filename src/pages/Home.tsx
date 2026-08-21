import { memo, lazy, Suspense, useEffect, useState } from 'react'
import { useI18n } from '../i18n'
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
import { useDeferredMount } from '../hooks/useDeferredMount'
import './Home.css'

// Loads three.js off the critical path: the page paints first, the sphere
// fades in once its chunk arrives (page bg matches the scene bg, no flash).
// Mounting is also deferred until the thread is idle (see useDeferredMount) so
// the chunk fetch + WebGL init never compete with the initial paint.
const SphereBackground = lazy(() => import('../components/home/SphereBackground'))

const HOME_PACKAGES = [0, 1, 2] as const

const Home = memo(() => {
  const { t } = useI18n()
  // The bottom bar (mobile/tablet only — hidden ≥1024px in CSS) shows only on the
  // hero, fading out as soon as the about section (.whoami-container) enters view.
  const [showBottomBar, setShowBottomBar] = useState(true)
  // Hold the three.js sphere back until after first paint + idle.
  const mountSphere = useDeferredMount()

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

  return (
    <div className="home-page">
      <Seo routeKey="home" />
      {mountSphere && (
        <Suspense fallback={null}>
          <SphereBackground />
        </Suspense>
      )}

      <div className="home-overlay">
        {/* Hero entrance is CSS-driven (see Home.css) so the prerendered text is
            visible without JS — it's the LCP element on mobile. */}
        <div className="home-overlay-inner">
          <h1 className="home-title">
            PAOLO.
            <br className="home-title-br" />
            DESIGN
          </h1>
          <p className="home-byline">BY PAOLO FRASSATO</p>
          <p className="home-subtitle">
            {t('home.tagline.prefix')}
            <strong style={{ fontWeight: tokens.typography.fontWeight.extrabold }}>
              {t('home.tagline.bold')}
            </strong>
          </p>
          <div className="hero-cta-group">
            <LangLink
              to="/match"
              aria-label={t('home.cta_match')}
              style={{ textDecoration: 'none', display: 'inline-block' }}
            >
              <Button showHighlight variant="match" size="lg">
                {t('home.cta_match')}
              </Button>
            </LangLink>
            <LangLink
              to="/services"
              aria-label={t('home.cta_services')}
              style={{ textDecoration: 'none', display: 'inline-block' }}
            >
              <Button variant="outline-light" size="lg">
                {t('home.cta_services')}
              </Button>
            </LangLink>
          </div>
        </div>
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
      <section className="home-manifesto" aria-labelledby="home-manifesto-link">
        <p className="home-manifesto-excerpt">{t('home.manifesto.excerpt')}</p>
        <LangLink to="/manifesto" id="home-manifesto-link" className="home-manifesto-link">
          {t('home.manifesto.link')} →
        </LangLink>
      </section>
      <ProjectsSection />
      <section className="home-services" aria-labelledby="home-services-title">
        <h2 id="home-services-title" className="home-services-title">
          {t('home.services.title')}
        </h2>
        <ul className="home-services-list">
          {HOME_PACKAGES.map(i => (
            <li key={i} className="home-services-item">
              <span className="home-services-name">{t(`home.services.${i}.name`)}</span>
              <span className="home-services-price">{t(`home.services.${i}.price`)}</span>
            </li>
          ))}
        </ul>
        <p className="home-services-note">{t('home.services.note')}</p>
        <LangLink to="/services" className="home-services-link">
          {t('home.services.link')} →
        </LangLink>
      </section>
      <ContactsSection />
      <ArtSection />
      <Footer />
    </div>
  )
})

Home.displayName = 'Home'

export default Home
