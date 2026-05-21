const STORAGE_KEY = 'cookie-consent'
const GA_MEASUREMENT_ID = 'G-KJEN5W4CN8'
const CONSENT_EVENT = 'consent-change'
const OPEN_BANNER_EVENT = 'cookie-banner-open'

export type ConsentValue = 'granted' | 'denied' | null

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

export function getConsent(): ConsentValue {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw === 'granted' || raw === 'denied' ? raw : null
}

export function setConsent(value: Exclude<ConsentValue, null>): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, value)
  window.dispatchEvent(new CustomEvent<ConsentValue>(CONSENT_EVENT, { detail: value }))
  if (value === 'granted') loadGtag()
}

export function clearConsent(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new CustomEvent<ConsentValue>(CONSENT_EVENT, { detail: null }))
}

let gtagLoaded = false

export function loadGtag(): void {
  if (typeof window === 'undefined' || gtagLoaded) return
  gtagLoaded = true

  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer!.push(args)
  }
  window.gtag('js', new Date())
  window.gtag('config', GA_MEASUREMENT_ID)

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
  document.head.appendChild(script)
}

export function initConsent(): void {
  if (getConsent() === 'granted') loadGtag()
}

export function onConsentChange(handler: (value: ConsentValue) => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const listener = (event: Event) => handler((event as CustomEvent<ConsentValue>).detail)
  window.addEventListener(CONSENT_EVENT, listener)
  return () => window.removeEventListener(CONSENT_EVENT, listener)
}

export function requestOpenBanner(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(OPEN_BANNER_EVENT))
}

export function onOpenBannerRequest(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(OPEN_BANNER_EVENT, handler)
  return () => window.removeEventListener(OPEN_BANNER_EVENT, handler)
}
