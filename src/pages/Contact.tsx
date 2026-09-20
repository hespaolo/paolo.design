import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import Footer from '../components/home/Footer'
import Button from '../components/common/Button'
import LangLink from '../components/common/LangLink'
import Eyebrow from '../components/ui/Eyebrow'
import { useI18n } from '../i18n'
import { getMailtoUrl } from '../config/contact'
import { track } from '../utils/analytics'
import './Contact.css'

/* The two qualifying questions, as radio groups.

   Deliberately NOT SegmentedControl: that atom is a tablist (role="tab",
   aria-controls, panels), which is the wrong semantics for a form field and
   would hand a screen reader a set of tabs that open nothing. These are radios,
   so they are <input type="radio"> — the geometry still comes from the capsule
   token, never from a hand-rolled radius. */
const NEEDS = ['brand', 'website', 'both', 'other'] as const
const BUDGETS = ['under', 'mid', 'over', 'unknown'] as const

type Need = (typeof NEEDS)[number]
type Budget = (typeof BUDGETS)[number]

type Values = {
  name: string
  email: string
  role: string
  need: Need | ''
  budget: Budget | ''
  message: string
}

type FieldName = keyof Values

const EMPTY: Values = { name: '', email: '', role: '', need: '', budget: '', message: '' }

/* Deliberately loose. A stricter pattern rejects real addresses (new TLDs,
   plus-addressing, quoted locals) and the only thing that actually proves an
   address works is the reply landing in it. This catches the typo, nothing more. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** The campaign parameters worth carrying into the notification email. */
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid']

/**
 * The paid-traffic landing.
 *
 * Everything here serves one number: the share of arrivals that send the form.
 * So it asks the six questions that make a reply possible and nothing else, and
 * hands the campaign parameters it arrived with to the server, so a lead can be
 * traced back to the ad group that paid for it.
 *
 * It does still inherit the site navbar from LangLayout, which is a leak on a
 * paid landing: every link in it is a way not to fill the form. Left in place
 * deliberately — stripping it is a layout decision, not a copy one.
 *
 * noindex, by ROUTE_CONFIGS: it must not compete with /services organically.
 */
const Contact = memo(() => {
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const navType = useNavigationType()
  useLayoutEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [navType])

  /* An ad group per service means the ad can say "brand identity" and the form
     can already have it ticked: /it/contact?need=brand */
  const presetNeed = searchParams.get('need')
  const [values, setValues] = useState<Values>(() => ({
    ...EMPTY,
    need: (NEEDS as readonly string[]).includes(presetNeed ?? '') ? (presetNeed as Need) : '',
  }))
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle')
  const [submitError, setSubmitError] = useState<string | null>(null)
  /* Errors appear on submit, then correct themselves as the field is fixed.
     Validating on every keystroke from the start shouts at someone who is
     simply still typing their email address. */
  const submitted = useRef(false)
  const errorRef = useRef<HTMLDivElement | null>(null)

  const campaign = useMemo(() => {
    const out: Record<string, string> = {}
    for (const key of UTM_KEYS) {
      const value = searchParams.get(key)
      if (value) out[key] = value.slice(0, 200)
    }
    return out
  }, [searchParams])

  useEffect(() => {
    track('form_start_view', { form: 'contact', ...campaign })
    // Once per arrival: campaign is stable for the life of the page.
  }, [campaign])

  const validate = useCallback(
    (v: Values): Partial<Record<FieldName, string>> => {
      const next: Partial<Record<FieldName, string>> = {}
      if (!v.name.trim()) next.name = t('contact.form.error.name')
      if (!EMAIL_RE.test(v.email.trim())) next.email = t('contact.form.error.email')
      if (!v.need) next.need = t('contact.form.error.need')
      if (v.message.trim().length < 10) next.message = t('contact.form.error.message')
      return next
    },
    [t],
  )

  const setField = useCallback(
    (field: FieldName, value: string) => {
      setValues(prev => {
        const next = { ...prev, [field]: value }
        if (submitted.current) setErrors(validate(next))
        return next
      })
    },
    [validate],
  )

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      submitted.current = true
      setSubmitError(null)

      const found = validate(values)
      setErrors(found)
      if (Object.keys(found).length > 0) {
        setStatus('idle')
        track('form_error', { form: 'contact', fields: Object.keys(found).join(',') })
        // Move the eye to the summary rather than silently marking fields below the fold.
        requestAnimationFrame(() => errorRef.current?.focus())
        return
      }

      setStatus('sending')
      const form = event.currentTarget
      // Honeypot: a field no human sees and every naive bot fills in.
      const trap = (form.elements.namedItem('hp_field') as HTMLInputElement | null)?.value

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...values,
            hp_field: trap ?? '',
            lang,
            page: window.location.pathname + window.location.search,
            campaign,
          }),
        })
        if (!res.ok) {
          setStatus('error')
          setSubmitError(t('contact.form.error.generic'))
          track('form_submit_failed', { form: 'contact', status: res.status })
          requestAnimationFrame(() => errorRef.current?.focus())
          return
        }
        /* The conversion itself is counted on /thank-you, which is the only
           page that proves the request actually left. Counting it here would
           count a click on a button, which is what the mailto already did. */
        navigate(`/${lang}/thank-you`, { replace: true, state: { fromForm: true } })
      } catch {
        setStatus('error')
        setSubmitError(t('contact.form.error.network'))
        track('form_submit_failed', { form: 'contact', status: 'network' })
        requestAnimationFrame(() => errorRef.current?.focus())
      }
    },
    [campaign, lang, navigate, t, validate, values],
  )

  const sending = status === 'sending'
  const errorList = (Object.keys(errors) as FieldName[]).filter(k => errors[k])
  const showSummary = errorList.length > 0 || submitError !== null

  const describedBy = (field: FieldName, extra?: string) =>
    [errors[field] ? `contact-error-${field}` : null, extra].filter(Boolean).join(' ') || undefined

  return (
    <div className="contact-page" id="contact-page">
      <Seo routeKey="contact" />

      <div className="contact-inner">
        <header className="contact-hero" id="contact-hero">
          <Eyebrow className="contact-eyebrow">{t('contact.eyebrow')}</Eyebrow>
          <h1 className="contact-title">{t('contact.title')}</h1>
          <p className="contact-subtitle">{t('contact.subtitle')}</p>
        </header>

        <form
          className="contact-form"
          id="contact-form"
          onSubmit={handleSubmit}
          noValidate
          aria-label={t('contact.aria.form')}
        >
          {/* Announced on submit, and focusable so the fix starts here. */}
          <div
            className={`contact-summary${showSummary ? ' is-visible' : ''}`}
            id="contact-error-summary"
            ref={errorRef}
            role="alert"
            tabIndex={-1}
            hidden={!showSummary}
          >
            <p className="contact-summary__title">{t('contact.form.error.title')}</p>
            <ul className="contact-summary__list">
              {errorList.map(field => (
                <li key={field}>
                  <a href={`#contact-${field}`}>{errors[field]}</a>
                </li>
              ))}
              {submitError && <li>{submitError}</li>}
            </ul>
          </div>

          <div className="contact-field">
            <label className="contact-label" htmlFor="contact-name">
              {t('contact.form.name.label')}
            </label>
            <input
              className={`contact-input${errors.name ? ' has-error' : ''}`}
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              value={values.name}
              onChange={e => setField('name', e.target.value)}
              placeholder={t('contact.form.name.placeholder')}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy('name')}
              disabled={sending}
            />
            {errors.name && (
              <p className="contact-error" id="contact-error-name">
                {errors.name}
              </p>
            )}
          </div>

          <div className="contact-field">
            <label className="contact-label" htmlFor="contact-email">
              {t('contact.form.email.label')}
            </label>
            <input
              className={`contact-input${errors.email ? ' has-error' : ''}`}
              id="contact-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={values.email}
              onChange={e => setField('email', e.target.value)}
              placeholder={t('contact.form.email.placeholder')}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={describedBy('email')}
              disabled={sending}
            />
            {errors.email && (
              <p className="contact-error" id="contact-error-email">
                {errors.email}
              </p>
            )}
          </div>

          <div className="contact-field">
            <label className="contact-label" htmlFor="contact-role">
              {t('contact.form.role.label')}{' '}
              <span className="contact-optional">{t('contact.form.optional')}</span>
            </label>
            <input
              className="contact-input"
              id="contact-role"
              name="role"
              type="text"
              autoComplete="organization-title"
              value={values.role}
              onChange={e => setField('role', e.target.value)}
              placeholder={t('contact.form.role.placeholder')}
              disabled={sending}
            />
          </div>

          <fieldset
            className="contact-fieldset"
            id="contact-need"
            aria-invalid={errors.need ? true : undefined}
            aria-describedby={describedBy('need')}
          >
            <legend className="contact-label">{t('contact.form.need.label')}</legend>
            <div className="contact-options">
              {NEEDS.map(option => (
                <label
                  className={`contact-option${values.need === option ? ' is-selected' : ''}`}
                  key={option}
                >
                  <input
                    type="radio"
                    name="need"
                    value={option}
                    checked={values.need === option}
                    onChange={() => setField('need', option)}
                    disabled={sending}
                  />
                  <span>{t(`contact.form.need.${option}`)}</span>
                </label>
              ))}
            </div>
            {errors.need && (
              <p className="contact-error" id="contact-error-need">
                {errors.need}
              </p>
            )}
          </fieldset>

          <fieldset className="contact-fieldset" id="contact-budget">
            <legend className="contact-label">
              {t('contact.form.budget.label')}{' '}
              <span className="contact-optional">{t('contact.form.optional')}</span>
            </legend>
            <p className="contact-hint" id="contact-budget-hint">
              {t('contact.form.budget.hint')}
            </p>
            <div className="contact-options" aria-describedby="contact-budget-hint">
              {BUDGETS.map(option => (
                <label
                  className={`contact-option${values.budget === option ? ' is-selected' : ''}`}
                  key={option}
                >
                  <input
                    type="radio"
                    name="budget"
                    value={option}
                    checked={values.budget === option}
                    onChange={() => setField('budget', option)}
                    disabled={sending}
                  />
                  <span>{t(`contact.form.budget.${option}`)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="contact-field">
            <label className="contact-label" htmlFor="contact-message">
              {t('contact.form.message.label')}
            </label>
            <textarea
              className={`contact-textarea${errors.message ? ' has-error' : ''}`}
              id="contact-message"
              name="message"
              rows={6}
              value={values.message}
              onChange={e => setField('message', e.target.value)}
              placeholder={t('contact.form.message.placeholder')}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={describedBy('message')}
              disabled={sending}
            />
            {errors.message && (
              <p className="contact-error" id="contact-error-message">
                {errors.message}
              </p>
            )}
          </div>

          {/* Honeypot. Off-screen rather than display:none, which some bots skip.
              The name and label mean nothing on purpose: Chrome's autofill
              matches "company" and would fill a real visitor's field for them,
              and the server answers a filled trap with a fake success, so that
              lead would vanish while /thank-you still counted it. autocomplete
              "off" alone does not stop Chrome; the data-* attributes tell the
              password managers (1Password, LastPass, Bitwarden, Dashlane) to
              leave it alone too. */}
          <div className="contact-trap" aria-hidden="true">
            <label htmlFor="contact-hp-field">Leave this empty</label>
            <input
              id="contact-hp-field"
              name="hp_field"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              data-1p-ignore
              data-lpignore="true"
              data-bwignore="true"
              data-form-type="other"
            />
          </div>

          <div className="contact-actions">
            <Button
              type="submit"
              variant="light"
              size="lg"
              showHighlight
              disabled={sending}
              trackingLabel="contact-submit"
            >
              {sending ? t('contact.form.sending') : t('contact.form.submit')}
            </Button>
            <p className="contact-privacy">
              {t('contact.form.privacy')}{' '}
              <LangLink to="/privacy" className="contact-privacy__link">
                {t('contact.form.privacy_link')}
              </LangLink>
            </p>
          </div>
        </form>

        <aside className="contact-alt" id="contact-alt">
          <p className="contact-alt__title">{t('contact.alt.title')}</p>
          <p className="contact-alt__body">{t('contact.alt.body')}</p>
          <a
            className="contact-alt__link"
            href={getMailtoUrl()}
            onClick={() => track('click', { label: 'contact-mailto-fallback', source: 'contact' })}
          >
            {t('contact.alt.cta')}
          </a>
        </aside>
      </div>

      <Footer />
    </div>
  )
})

Contact.displayName = 'Contact'

export default Contact
