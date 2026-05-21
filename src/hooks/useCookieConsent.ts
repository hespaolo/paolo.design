import { useCallback, useEffect, useState } from 'react'
import {
  type ConsentValue,
  getConsent,
  onConsentChange,
  requestOpenBanner,
  setConsent,
} from '../utils/consent'

export function useCookieConsent() {
  const [consent, setConsentState] = useState<ConsentValue>(() => getConsent())

  useEffect(() => onConsentChange(setConsentState), [])

  const accept = useCallback(() => setConsent('granted'), [])
  const reject = useCallback(() => setConsent('denied'), [])
  const openBanner = useCallback(() => requestOpenBanner(), [])

  return { consent, accept, reject, openBanner }
}
