import { memo, useLayoutEffect } from 'react'
import { useNavigationType } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import Footer from '../components/home/Footer'
import LangLink from '../components/common/LangLink'
import { useI18n } from '../i18n'
import { renderRichText } from '../utils/renderRichText'
import './Manifesto.css'

const METHOD_STEPS = [0, 1, 2, 3] as const
const STARS = [0, 1, 2, 3] as const

/**
 * One argument read top to bottom, with no section headings to break it into
 * chapters: the page states a position, and a position is a single stretch of
 * reasoning. The four method steps keep their numbers because they are a real
 * sequence, and the page obeys the rule it states, so the pull quote is the one
 * loud thing on it.
 */
const Manifesto = memo(() => {
  const { t } = useI18n()

  // Top on entry, but not on browser back/forward, where ScrollMemory
  // (App.tsx) restores the saved position instead.
  const navType = useNavigationType()
  useLayoutEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [navType])

  return (
    <div className="manifesto-page">
      <Seo routeKey="manifesto" />

      {/* A div, not a second <main>: the app shell already provides the one main landmark. */}
      <div className="manifesto-inner">
        <h1 className="manifesto-title">{t('manifesto.hero.title')}</h1>
        <p className="manifesto-lead">{t('manifesto.lead')}</p>

        <div className="manifesto-flow">
          <p>{renderRichText(t('manifesto.body.0'))}</p>

          <ol className="manifesto-method" aria-label={t('manifesto.method.aria')}>
            {METHOD_STEPS.map(step => (
              <li key={step} className="manifesto-step">
                {t(`manifesto.method.${step}`)}
              </li>
            ))}
          </ol>

          <p>{renderRichText(t('manifesto.method.note'))}</p>
          <p>{renderRichText(t('manifesto.proof'))}</p>
          <p>
            <LangLink to="/match" className="manifesto-link">
              {t('manifesto.proofLink')}
            </LangLink>
          </p>

          <p>{t('manifesto.style')}</p>
        </div>

        {/* The one loud moment on the page, and the page's own argument for why
            it is the only one. */}
        <figure className="manifesto-rule">
          <blockquote>{t('manifesto.rule')}</blockquote>
        </figure>

        <div className="manifesto-flow">
          <p>{renderRichText(t('manifesto.rule.body'))}</p>
          <p>
            <LangLink to="/art" className="manifesto-link">
              {t('manifesto.artLink')}
            </LangLink>
          </p>
        </div>

        <section className="manifesto-stars" aria-label={t('manifesto.stars.aria')}>
          {/* Tabbable because on phones this becomes a scrolling rail with no
              focusable children inside it: a region you can only reach with a
              finger is a region a keyboard cannot read. */}
          {/* No role override: it stays a list, so its items stay list items. */}
          <ul className="manifesto-stars-rail" tabIndex={0} aria-label={t('manifesto.stars.aria')}>
            {STARS.map(star => (
              <li key={star} className="manifesto-star">
                <h2 className="manifesto-star-name">{t(`manifesto.stars.${star}.name`)}</h2>
                <p className="manifesto-star-take">
                  {renderRichText(t(`manifesto.stars.${star}.take`))}
                </p>
              </li>
            ))}
          </ul>
          <p className="manifesto-outside">{renderRichText(t('manifesto.stars.outside'))}</p>
        </section>
      </div>

      <Footer />
    </div>
  )
})

Manifesto.displayName = 'Manifesto'

export default Manifesto
