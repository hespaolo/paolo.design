import { memo, useLayoutEffect, useMemo } from 'react'
import { useNavigationType } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import Footer from '../components/home/Footer'
import LangLink from '../components/common/LangLink'
import { useI18n } from '../i18n'
import { renderRichText } from '../utils/renderRichText'
import { getMailtoUrl } from '../config/contact'
import { SITE_ORIGIN } from '../utils/seo'
import './About.css'

/**
 * Timeline steps, oldest first. `when` holds a duration or a phase label rather
 * than a year: the years aren't recorded anywhere in the repo, and a plausible
 * guess on a CV is worse than an honest span. Swap them for real dates in the
 * `about.timeline.N.when` keys when they're known.
 */
const STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const

/** The last step is the present one and reads differently from the history above it. */
const CURRENT_STEP = STEPS[STEPS.length - 1]

const About = memo(() => {
  const { t, lang } = useI18n()

  // Top on entry, but not on browser back/forward, where ScrollMemory
  // (App.tsx) restores the saved position instead.
  const navType = useNavigationType()
  useLayoutEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [navType])

  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      mainEntity: { '@id': `${SITE_ORIGIN}/#paolo` },
      url: `${SITE_ORIGIN}/${lang}/about`,
    }),
    [lang],
  )

  return (
    <div className="about-page">
      <Seo routeKey="about" extraJsonLd={jsonLd} />
      <main className="about-inner">
        <header className="about-hero">
          <p className="about-eyebrow">{t('about.hero.eyebrow')}</p>
          <h1>{t('about.hero.title')}</h1>
          <p className="about-intro">{renderRichText(t('about.hero.intro'))}</p>
        </header>

        <section className="about-section" aria-labelledby="about-timeline-title">
          <h2 id="about-timeline-title">{t('about.timeline.title')}</h2>
          <ol className="about-timeline">
            {STEPS.map(i => (
              <li
                key={i}
                className="about-step"
                data-current={i === CURRENT_STEP ? 'true' : undefined}
              >
                <span className="about-step-when">{t(`about.timeline.${i}.when`)}</span>
                <h3 className="about-step-what">{t(`about.timeline.${i}.what`)}</h3>
                <p className="about-step-body">{renderRichText(t(`about.timeline.${i}.body`))}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="about-section" aria-labelledby="about-now-title">
          <h2 id="about-now-title">{t('about.now.title')}</h2>
          <p className="about-prose">{renderRichText(t('about.now.body'))}</p>
        </section>

        <div className="about-cta">
          <h2>{t('about.cta.title')}</h2>
          <div className="about-cta-actions">
            <LangLink to="/services" className="about-cta-link">
              {t('about.cta.services')} →
            </LangLink>
            <a href={getMailtoUrl()} className="about-cta-link">
              {t('about.cta.mail')} →
            </a>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
})

About.displayName = 'About'

export default About
