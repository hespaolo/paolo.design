import { memo, useCallback, useEffect, useRef, useState } from 'react'
import type { AnimationEvent } from 'react'
import { useI18n } from '../../i18n'
import LangLink from '../common/LangLink'
import { getConsent, initConsent, onOpenBannerRequest, setConsent } from '../../utils/consent'
import './CookieBanner.css'

/* Longer than the exit animation, so the banner still leaves when the
   animation never runs (an old browser, a test runner). */
const EXIT_FALLBACK_MS = 400

const CookieBanner = memo(() => {
  const { t } = useI18n()
  const [visible, setVisible] = useState(false)
  // The banner slid up to arrive, so it slides back down to leave: it stays
  // mounted while `closing`, and unmounts once that animation has ended.
  const [closing, setClosing] = useState(false)
  const exitTimer = useRef<number | null>(null)

  const clearExitTimer = () => {
    if (exitTimer.current !== null) {
      window.clearTimeout(exitTimer.current)
      exitTimer.current = null
    }
  }

  const finishClose = useCallback(() => {
    clearExitTimer()
    setClosing(false)
    setVisible(false)
  }, [])

  useEffect(() => {
    initConsent()
    if (getConsent() === null) setVisible(true)
    return onOpenBannerRequest(() => {
      clearExitTimer()
      setClosing(false)
      setVisible(true)
    })
  }, [])

  useEffect(() => clearExitTimer, [])

  if (!visible) return null

  const dismiss = (choice: 'granted' | 'denied') => {
    setConsent(choice)
    if (closing) return
    setClosing(true)
    exitTimer.current = window.setTimeout(finishClose, EXIT_FALLBACK_MS)
  }
  const accept = () => dismiss('granted')
  const reject = () => dismiss('denied')

  const handleAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    // Only the banner's own exit: the buttons' transitions do not bubble here,
    // but the entrance animation ends on this same element.
    if (closing && event.target === event.currentTarget) finishClose()
  }

  return (
    <div
      className={`cookie-banner${closing ? ' is-closing' : ''}`}
      role="dialog"
      aria-live="polite"
      aria-label={t('cookie_banner.aria')}
      onAnimationEnd={handleAnimationEnd}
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
