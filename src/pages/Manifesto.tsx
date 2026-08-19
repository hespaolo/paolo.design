import { memo, useLayoutEffect } from 'react'
import { useNavigationType } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import Footer from '../components/home/Footer'
import LangLink from '../components/common/LangLink'
import { useI18n } from '../i18n'
import { renderRichText } from '../utils/renderRichText'
import { getMailtoUrl } from '../config/contact'
import './Manifesto.css'

const METHOD_STEPS = [0, 1, 2, 3] as const
const STARS = [0, 1, 2, 3] as const

/**
 * The manifesto: thesis → method → style → the "no" → north stars.
 * Blocks 1-4 read in sequence (single column); the stars can sit in cards.
 * Every claim is anchored to something visible on this site (/match, /world).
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
      <main className="manifesto-inner">
        <header className="manifesto-hero">
          <h1>{t('manifesto.hero.title')}</h1>
        </header>

        <section className="manifesto-block">
          <h2>{t('manifesto.thesis.title')}</h2>
          <p>{renderRichText(t('manifesto.thesis.body'))}</p>
          <p>{t('manifesto.thesis.consequence')}</p>
          <p className="manifesto-aside">{t('manifesto.thesis.bridge')}</p>
        </section>

        <section className="manifesto-block">
          <h2>{t('manifesto.method.title')}</h2>
          <ol className="manifesto-method">
            {METHOD_STEPS.map((i) => (
              <li key={i}>{renderRichText(t(`manifesto.method.${i}`))}</li>
            ))}
          </ol>
          <p className="manifesto-aside">{t('manifesto.method.note')}</p>
          <p>{renderRichText(t('manifesto.method.proof'))}</p>
          <LangLink to="/match" className="manifesto-link">
            {t('manifesto.method.proofLink')} →
          </LangLink>
        </section>

        <section className="manifesto-block">
          <h2>{t('manifesto.style.title')}</h2>
          <p>{t('manifesto.style.body')}</p>
          <p className="manifesto-rule">{renderRichText(t('manifesto.style.rule'))}</p>
          <p>{t('manifesto.style.anchor')}</p>
          <LangLink to="/world" className="manifesto-link">
            {t('manifesto.style.anchorLink')} →
          </LangLink>
        </section>

        <section className="manifesto-block">
          <h2>{t('manifesto.no.title')}</h2>
          <p>{renderRichText(t('manifesto.no.body'))}</p>
        </section>

        <section className="manifesto-block">
          <h2>{t('manifesto.stars.title')}</h2>
          <div className="manifesto-stars">
            {STARS.map((i) => (
              <article key={i} className="manifesto-star">
                <h3>{t(`manifesto.stars.${i}.name`)}</h3>
                <p>{renderRichText(t(`manifesto.stars.${i}.take`))}</p>
              </article>
            ))}
          </div>
          <p>{renderRichText(t('manifesto.stars.outside'))}</p>
          <p className="manifesto-closing">{t('manifesto.stars.closing')}</p>
        </section>

        <div className="manifesto-cta">
          <a href={getMailtoUrl()} className="manifesto-cta-link">
            {t('manifesto.cta.label')} →
          </a>
        </div>
      </main>
      <Footer />
    </div>
  )
})

Manifesto.displayName = 'Manifesto'

export default Manifesto
