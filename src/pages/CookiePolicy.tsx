import { memo } from 'react'
import { useI18n } from '../i18n'
import LegalPageLayout, { LegalSection } from '../components/legal/LegalPageLayout'
import { useCookieConsent } from '../hooks/useCookieConsent'
import Seo from '../components/seo/Seo'

const SECTIONS = ['what', 'technical', 'analytics', 'third_party', 'browser'] as const

const CookiePolicy = memo(() => {
  const { t } = useI18n()
  const { openBanner } = useCookieConsent()
  return (
    <LegalPageLayout title={t('legal.cookie.title')} lastUpdated={t('legal.cookie.updated_date')}>
      <Seo routeKey="cookie-policy" />
      {SECTIONS.map((key) => (
        <LegalSection
          key={key}
          title={t(`legal.cookie.${key}.title`)}
          body={t(`legal.cookie.${key}.body`)}
        />
      ))}
      <section className="legal-section">
        <h2 className="legal-section__title">{t('legal.cookie.manage.title')}</h2>
        <p className="legal-section__paragraph">{t('legal.cookie.manage.body')}</p>
        <button
          type="button"
          onClick={openBanner}
          className="legal-section__paragraph"
          style={{
            display: 'inline-block',
            marginTop: 8,
            padding: '10px 22px',
            borderRadius: 999,
            border: '1px solid #111',
            background: '#111',
            color: '#fff',
            cursor: 'pointer',
            font: 'inherit',
            fontWeight: 600,
          }}
        >
          {t('legal.cookie.manage.button')}
        </button>
      </section>
    </LegalPageLayout>
  )
})

CookiePolicy.displayName = 'CookiePolicy'

export default CookiePolicy
