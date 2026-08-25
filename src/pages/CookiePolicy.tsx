import { memo } from 'react'
import { useI18n } from '../i18n'
import LegalPageLayout, { LegalSection } from '../components/legal/LegalPageLayout'
import { useCookieConsent } from '../hooks/useCookieConsent'
import Seo from '../components/seo/Seo'
import Button from '../components/common/Button'

const SECTIONS = ['what', 'technical', 'analytics', 'third_party', 'browser'] as const

const CookiePolicy = memo(() => {
  const { t } = useI18n()
  const { openBanner } = useCookieConsent()
  return (
    <LegalPageLayout title={t('legal.cookie.title')} lastUpdated={t('legal.cookie.updated_date')}>
      <Seo routeKey="cookie-policy" />
      {SECTIONS.map(key => (
        <LegalSection
          key={key}
          title={t(`legal.cookie.${key}.title`)}
          body={t(`legal.cookie.${key}.body`)}
        />
      ))}
      <section className="legal-section">
        <h2 className="legal-section__title">{t('legal.cookie.manage.title')}</h2>
        <p className="legal-section__paragraph">{t('legal.cookie.manage.body')}</p>
        {/* Reopens the consent banner. The shared Button, not a hand-drawn
            capsule: the old inline style carried its own hex fill and radius. */}
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={openBanner}
          style={{ marginTop: 'var(--dt-spacing-2)' }}
        >
          {t('legal.cookie.manage.button')}
        </Button>
      </section>
    </LegalPageLayout>
  )
})

CookiePolicy.displayName = 'CookiePolicy'

export default CookiePolicy
