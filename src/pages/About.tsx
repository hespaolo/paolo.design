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
 */
const STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const

/** Employer sites, by step. Not in i18n: a URL is not copy, and keeping it out
 *  of the language files stops the same link from drifting across three of them. */
const STEP_LINKS: Partial<Record<number, string>> = {
  1: 'https://www.dierresoftware.com/it',
  2: 'https://neosyn.it',
  3: 'https://www.corley.it',
}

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
                <h3 className="about-step-what">
                  {STEP_LINKS[i] ? (
                    <a
                      className="about-step-link"
                      href={STEP_LINKS[i]}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t(`about.timeline.${i}.what`)}
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          d="M7 17 17 7M7 7h10v10"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </a>
                  ) : (
                    t(`about.timeline.${i}.what`)
                  )}
                </h3>
                <p className="about-step-body">{renderRichText(t(`about.timeline.${i}.body`))}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* The timeline says how he got here; this says what it made him. It sits
            between the two on purpose, and it is written as a question with the
            answer right under it: that shape is what search engines lift into a
            snippet and what assistants quote. */}
        <section className="about-section" aria-labelledby="about-design-engineer-title">
          <h2 id="about-design-engineer-title">{t('about.design_engineer.title')}</h2>
          <p className="about-prose">{renderRichText(t('about.design_engineer.body'))}</p>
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
