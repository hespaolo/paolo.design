import { memo, useLayoutEffect } from 'react'
import type { ReactNode } from 'react'
import { useNavigationType } from 'react-router-dom'
import LangLink from '../common/LangLink'
import Footer from '../home/Footer'
import { useI18n } from '../../i18n'
import './LegalPage.css'

interface LegalPageLayoutProps {
  title: string
  lastUpdated: string
  children: ReactNode
}

const LegalPageLayout = memo(({ title, lastUpdated, children }: LegalPageLayoutProps) => {
  const { t } = useI18n()

  // Top on entry — but not on browser back/forward, where ScrollMemory
  // (App.tsx) restores the saved position instead.
  const navType = useNavigationType()
  useLayoutEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [navType])

  return (
    <div className="legal-page" data-darkreader-mode="disabled">
      <div className="legal-page__container">
        <LangLink to="/home" className="legal-page__back">
          ← {t('legal.back_home')}
        </LangLink>
        <h1 className="legal-page__title">{title}</h1>
        <p className="legal-page__updated">
          {t('legal.last_updated')}: {lastUpdated}
        </p>
        <div className="legal-page__content">{children}</div>
      </div>
      <Footer />
    </div>
  )
})

LegalPageLayout.displayName = 'LegalPageLayout'

export default LegalPageLayout

interface SectionProps {
  title: string
  body: string
}

export const LegalSection = memo(({ title, body }: SectionProps) => (
  <section className="legal-section">
    <h2 className="legal-section__title">{title}</h2>
    {body.split('\n\n').map((paragraph, idx) => {
      const trimmed = paragraph.trim()
      if (trimmed.startsWith('- ')) {
        const items = trimmed
          .split('\n')
          .map((line) => line.replace(/^- /, '').trim())
          .filter(Boolean)
        return (
          <ul className="legal-section__list" key={idx}>
            {items.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        )
      }
      return (
        <p className="legal-section__paragraph" key={idx}>
          {trimmed}
        </p>
      )
    })}
  </section>
))

LegalSection.displayName = 'LegalSection'
