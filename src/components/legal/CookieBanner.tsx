import { memo, useEffect, useState } from 'react'
import { useI18n } from '../../i18n'
import LangLink from '../common/LangLink'
import { getConsent, initConsent, onOpenBannerRequest, setConsent } from '../../utils/consent'
import './CookieBanner.css'

const CookieBanner = memo(() => {
  const { t } = useI18n()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    initConsent()
    if (getConsent() === null) setVisible(true)
    return onOpenBannerRequest(() => setVisible(true))
  }, [])

  if (!visible) return null

  const accept = () => {
    setConsent('granted')
    setVisible(false)
  }
  const reject = () => {
    setConsent('denied')
    setVisible(false)
  }

  return (
    <div
      className="cookie-banner"
      role="dialog"
      aria-live="polite"
      aria-label={t('cookie_banner.aria')}
    >
      <p className="cookie-banner__message">
        {t('cookie_banner.message')}{' '}
        <LangLink to="/cookie-policy" className="cookie-banner__link">
          {t('cookie_banner.link')}
        </LangLink>
      </p>
      <div className="cookie-banner__actions">
        <button
          type="button"
          className="cookie-banner__btn cookie-banner__btn--reject tap-44"
          onClick={reject}
        >
          {t('cookie_banner.reject')}
        </button>
        <button
          type="button"
          className="cookie-banner__btn cookie-banner__btn--accept tap-44"
          onClick={accept}
        >
          {t('cookie_banner.accept')}
        </button>
      </div>
    </div>
  )
})

CookieBanner.displayName = 'CookieBanner'

export default CookieBanner
