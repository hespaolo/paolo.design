import { memo, lazy, Suspense, useEffect } from 'react'
import { useI18n } from '../i18n'
import HomeBottomBar from '../components/home/HomeBottomBar'
import Button from '../components/common/Button'
import LangLink from '../components/common/LangLink'
import Seo from '../components/seo/Seo'
import { useDeferredMount } from '../hooks/useDeferredMount'
import './Home.css'

const SphereBackground = lazy(() => import('../components/home/SphereBackground'))

const Contemporary = memo(() => {
  const { t } = useI18n()
  // Defer the three.js sphere until after first paint + idle.
  const mountSphere = useDeferredMount()

  useEffect(() => {
    document.body.classList.add('home-page')
    return () => {
      document.body.classList.remove('home-page')
    }
  }, [])

  return (
    <div className="home-page contemporary-page">
      <Seo routeKey="contemporary" />
      {mountSphere && (
        <Suspense fallback={null}>
          <SphereBackground />
        </Suspense>
      )}

      <div className="home-overlay">
        {/* CSS-driven hero entrance (see Home.css) so the prerendered text paints
            without waiting for JS hydration. */}
        <div className="home-overlay-inner">
          <h1 className="home-title">PAOLO.</h1>
          <img
            src="/contemporary/contemporary-text.svg"
            alt="Contemporary"
            className="contemporary-text-svg"
          />

          <p className="home-subtitle" style={{ paddingRight: 0 }}>
            {t('contemporary.tagline.line1')}
            <br className="tagline-br" />
            {t('contemporary.tagline.line2')}
            <br className="tagline-br" />
            {t('contemporary.tagline.line3')}
          </p>
          <p
            className="home-byline"
            style={{
              padding: 'revert',
              letterSpacing: 'normal',
              fontSize: 'clamp(1.5rem, 3vw, 2.5rem)',
            }}
          >
            NO!
          </p>

          <p className="home-subtitle">
            {t('contemporary.facet_explainer')}
            <br />
            <br />
            {t('contemporary.facet_below')}
          </p>
          <div className="hero-cta-group">
            <LangLink
              to="/match?standalone=true"
              aria-label={t('home.cta_match')}
              style={{ textDecoration: 'none', display: 'inline-block' }}
            >
              <Button showHighlight variant="match" size="lg">
                {t('home.cta_match')}
              </Button>
            </LangLink>
            <LangLink
              to="/queer"
              aria-label="Queer?"
              style={{ textDecoration: 'none', display: 'inline-block' }}
            >
              <Button variant="outline-light" size="lg">
                Queer?
              </Button>
            </LangLink>
          </div>
        </div>
      </div>
      <HomeBottomBar
        leftText=""
        buttonLabel={t('home.cta_match')}
        buttonTo="/match?standalone=true"
        buttonHighlight
        buttonVariant="match"
        showLeftText={false}
        isVisible={true}
        secondaryButtonLabel="Queer?"
        secondaryButtonTo="/queer"
        secondaryButtonVariant="outline-light"
      />
    </div>
  )
})

Contemporary.displayName = 'Contemporary'

export default Contemporary
