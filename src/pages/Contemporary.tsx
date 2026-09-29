import { memo, lazy, Suspense, useEffect } from 'react'
import { useI18n } from '../i18n'
import HomeBottomBar from '../components/home/HomeBottomBar'
import ButtonLink from '../components/common/ButtonLink'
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
          <SphereBackground stageHeight="100%" />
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
              fontSize: 'var(--dt-typography-fontSize-fluid-xl-3xl)',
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
            <ButtonLink
              to="/match?standalone=true"
              showHighlight
              variant="match"
              size="lg"
              aria-label={t('home.cta_match')}
            >
              {t('home.cta_match')}
            </ButtonLink>
            <ButtonLink to="/queer" variant="outline-light" size="lg" aria-label="Queer?">
              Queer?
            </ButtonLink>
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
