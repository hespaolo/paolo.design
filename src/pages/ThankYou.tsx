import { memo, useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import Footer from '../components/home/Footer'
import ButtonLink from '../components/common/ButtonLink'
import Eyebrow from '../components/ui/Eyebrow'
import { useI18n } from '../i18n'
import { track } from '../utils/analytics'
import './Contact.css'

const STEPS = [0, 1, 2] as const

/* One sessionStorage flag per history entry that has already reported its lead.
   The router keeps `fromForm` in history.state, and so does the browser across a
   reload and a Back/Forward, so the flag alone would count the same lead again.
   location.key survives both too, which is what makes it the right thing to
   remember. */
const LEAD_KEY_PREFIX = 'lead-counted:'

/**
 * The conversion page.
 *
 * This is the page a Google Ads conversion will eventually be counted on, which
 * is the whole reason it exists: a click on a mailto link proves that someone
 * opened a mail client, arriving here proves the request actually left.
 *
 * `generate_lead` fires only when the navigation carried `fromForm`, which
 * Contact sets on submit, and only once per history entry: someone typing the
 * URL has no flag, and a reload or Back/Forward lands on an entry that already
 * counted. The route is noindex, so it cannot be found in the first place.
 */
const ThankYou = memo(() => {
  const { t } = useI18n()
  const location = useLocation()
  const fromForm = (location.state as { fromForm?: boolean } | null)?.fromForm === true
  // StrictMode mounts effects twice in development; one lead is one lead.
  const counted = useRef(false)

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (!fromForm || counted.current) return
    counted.current = true
    const storageKey = LEAD_KEY_PREFIX + location.key
    try {
      if (sessionStorage.getItem(storageKey)) return
      sessionStorage.setItem(storageKey, '1')
    } catch {
      // Storage blocked: count anyway. Missing a real lead costs more than the
      // rare reload that would be counted twice.
    }
    track('generate_lead', { form: 'contact' })
  }, [fromForm, location.key])

  return (
    <div className="thankyou-page" id="thankyou-page">
      <Seo routeKey="thank-you" />

      <div className="thankyou-inner">
        <header id="thankyou-hero">
          <Eyebrow className="thankyou-eyebrow">{t('thank_you.eyebrow')}</Eyebrow>
          <h1 className="thankyou-title">{t('thank_you.title')}</h1>
          <p className="thankyou-body">{t('thank_you.body')}</p>
        </header>

        <section className="thankyou-next" id="thankyou-next">
          <h2 className="thankyou-next__title">{t('thank_you.next.title')}</h2>
          <ol className="thankyou-next__list">
            {STEPS.map(step => (
              <li className="thankyou-next__item" key={step}>
                {t(`thank_you.next.${step}`)}
              </li>
            ))}
          </ol>
        </section>

        <div className="thankyou-actions" id="thankyou-actions">
          <ButtonLink to="/match" variant="light" size="lg" trackingLabel="thankyou-work">
            {t('thank_you.cta_work')}
          </ButtonLink>
          {/* ghost, not outline-light: that variant is a white fill with a grey
              rim, so next to the primary the two read as the same button and
              neither one leads. */}
          <ButtonLink to="/services" variant="ghost" size="lg" trackingLabel="thankyou-services">
            {t('thank_you.cta_services')}
          </ButtonLink>
        </div>
      </div>

      <Footer />
    </div>
  )
})

ThankYou.displayName = 'ThankYou'

export default ThankYou
