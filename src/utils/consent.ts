const STORAGE_KEY = 'cookie-consent'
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
  updateGtagConsent(value)
}

export function clearConsent(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new CustomEvent<ConsentValue>(CONSENT_EVENT, { detail: null }))
}

export function isGAReady(): boolean {
  return getConsent() === 'granted'
}

function updateGtagConsent(value: Exclude<ConsentValue, null>): void {
  if (typeof window === 'undefined') return
  window.gtag?.('consent', 'update', {
    analytics_storage: value === 'granted' ? 'granted' : 'denied',
  })
}

export function initConsent(): void {
  // gtag.js is bootstrapped in index.html with Consent Mode v2 defaults
  // hydrated from localStorage, so no runtime init is needed here.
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
