import { memo } from 'react'
import { useI18n } from '../i18n'
import LegalPageLayout, { LegalSection } from '../components/legal/LegalPageLayout'
import Seo from '../components/seo/Seo'

const SECTIONS = [
  'intro',
  'owner',
  'data_collected',
  'purposes',
  'legal_basis',
  'recipients',
  'transfer',
  'retention',
  'rights',
  'contact',
  'changes',
] as const

const PrivacyPolicy = memo(() => {
  const { t } = useI18n()
  return (
    <LegalPageLayout title={t('legal.privacy.title')} lastUpdated={t('legal.privacy.updated_date')}>
      <Seo routeKey="privacy" />
      {SECTIONS.map((key) => (
        <LegalSection
          key={key}
          title={t(`legal.privacy.${key}.title`)}
          body={t(`legal.privacy.${key}.body`)}
        />
      ))}
    </LegalPageLayout>
  )
})

PrivacyPolicy.displayName = 'PrivacyPolicy'

export default PrivacyPolicy
