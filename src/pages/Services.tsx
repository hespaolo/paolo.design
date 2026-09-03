import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigationType } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import Footer from '../components/home/Footer'
import LangLink from '../components/common/LangLink'
import Button from '../components/common/Button'
import PriceRoll from '../components/ui/PriceRoll'
import SegmentedControl from '../components/ui/SegmentedControl'
import { useI18n } from '../i18n'
import { renderRichText } from '../utils/renderRichText'
import { getMailtoUrl } from '../config/contact'
import { SITE_ORIGIN } from '../utils/seo'
import Eyebrow from '../components/ui/Eyebrow'
import './Services.css'

const PACKAGES = [0, 1, 2] as const
const PROCESS_STEPS = [0, 1, 2, 3] as const
/** One accordion for the lot: terms first, then the glossary. */
/* The FAQ, in one list. "How does payment work" moved out (the split is on the
   card, next to the price, where the decision is made) and the glossary's GDPR
   entry repeated the answer two rows above it. SEO and GEO were two entries
   describing one choice, so they are one. */
const TERMS = [0, 1, 2, 3, 4] as const
const GLOSSARY = [0, 1] as const
/** The GDPR answer is the one that earns a link to the privacy policy. */
const GDPR_TERM = 3
/* Longer than the panel's exit animation, so a panel still lets go of its
   <details> when the animation never runs (an old browser, a test runner). */
const PANEL_EXIT_FALLBACK_MS = 450

/** Per-package copy shape. Kept as literal index lists so `t()` never probes a missing key. */
const INCLUDES = { 0: [0, 1, 2, 3, 4], 1: [0, 1, 2, 3, 4, 5], 2: [0, 1, 2, 3, 4, 5] } as const
const EXCLUDES = { 0: [0, 1, 2], 1: [0, 1, 2], 2: [0, 1] } as const
/** Each tier carries one add-on, priced at +20% of the package. */
const HAS_UPSELL = { 0: true, 1: true, 2: true } as const
const FEATURED = 1
/** Starting prices, for the Offer JSON-LD. The visible copy lives in i18n. */
const MIN_PRICE = { 0: 1500, 1: 2500, 2: 5000 } as const

/**
 * Packages and pricing.
 *
 * Deliberately thin on the surface: the decision is made on the price, the one
 * line saying who it is for, and the proof it has been done before. Everything
 * that only matters *after* that decision — the rest of the scope, the delivery
 * facts, the commercial terms — is one tap away, in a single accordion
 * instead of three sections with three type treatments.
 *
 * None of it is removed from the DOM: the prerender and the AI crawlers read the
 * closed blocks too, and the commercial terms are the highest-value text here.
 */
const Services = memo(() => {
  const { t } = useI18n()

  // Top on entry, but not on browser back/forward, where ScrollMemory
  // (App.tsx) restores the saved position instead.
  const navType = useNavigationType()
  useLayoutEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [navType])

  // Below 1024px one package shows at a time: three stacked cards ran 4.5
  // screens of near-identical layout, so nothing was actually comparable.
  const [activeTier, setActiveTier] = useState<number>(FEATURED)
  // The upsell used to be a paragraph nobody read. As a switch that visibly
  // moves the price, it becomes the small concrete decision it should be.
  const [withUpsell, setWithUpsell] = useState<Record<number, boolean>>({})
  // Only one add-on explanation open at a time — they are one line apart.
  const [openInfo, setOpenInfo] = useState<number | null>(null)
  // Same rule for the two panels on each card, and across all three of them.
  // On desktop those panels float over the grid: two open at once sat on top of
  // each other, and the one underneath was unreadable and unclosable.
  const [openPanel, setOpenPanel] = useState<string | null>(null)
  // The panel on its way back into its press point. Its <details> stays open
  // while it is here, so the exit can play on a panel that is still in the
  // DOM; it lets go on animationend, or on the fallback timer.
  const [closingPanel, setClosingPanel] = useState<string | null>(null)
  const exitTimer = useRef<number | null>(null)
  // Where the finger or the cursor landed, so the panel can grow out of it.
  const originRef = useRef<{ x: number; y: number } | null>(null)

  const finishClose = useCallback(() => {
    if (exitTimer.current !== null) {
      window.clearTimeout(exitTimer.current)
      exitTimer.current = null
    }
    setClosingPanel(null)
  }, [])

  useEffect(
    () => () => {
      if (exitTimer.current !== null) window.clearTimeout(exitTimer.current)
    },
    [],
  )

  const closePanel = useCallback(
    (id: string) => {
      setOpenPanel(null)
      // Below 1024px the panel is inline and folds with the height transition:
      // the mirrored exit only exists where the entrance does.
      if (!window.matchMedia('(min-width: 1024px)').matches) return
      finishClose()
      setClosingPanel(id)
      exitTimer.current = window.setTimeout(finishClose, PANEL_EXIT_FALLBACK_MS)
    },
    [finishClose],
  )

  // Controlled, not native: a <details> left to itself has no idea the other
  // five exist. preventDefault keeps the browser from toggling it as well,
  // which would fight the state on the next click.
  const togglePanel = useCallback(
    (id: string, event: React.MouseEvent) => {
      event.preventDefault()
      originRef.current = { x: event.clientX, y: event.clientY }
      if (openPanel === id) {
        closePanel(id)
      } else {
        if (openPanel) closePanel(openPanel)
        // Caught on its way out: it just stays.
        if (closingPanel === id) finishClose()
        setOpenPanel(id)
      }
      setOpenInfo(null)
    },
    [openPanel, closingPanel, closePanel, finishClose],
  )

  const handlePanelAnimationEnd = useCallback(
    (id: string, event: React.AnimationEvent) => {
      // Only the panel's own exit, not the nested ones bubbling up.
      if (closingPanel === id && event.target === event.currentTarget) finishClose()
    },
    [closingPanel, finishClose],
  )

  // The panel grows out of the point that opened it. Measured after layout,
  // because the panel is centred on its summary and is wider than the card:
  // the click's share of the summary is not its share of the panel.
  useLayoutEffect(() => {
    if (!openPanel) return
    const panel = document.querySelector<HTMLElement>(`[data-panel="${openPanel}"]`)
    const origin = originRef.current
    if (!panel) return

    if (origin) {
      const rect = panel.getBoundingClientRect()
      const clamp = (value: number) => Math.max(0, Math.min(100, value))
      panel.style.setProperty(
        '--reveal-x',
        `${clamp(((origin.x - rect.left) / rect.width) * 100)}%`,
      )
      panel.style.setProperty(
        '--reveal-y',
        `${clamp(((origin.y - rect.top) / rect.height) * 100)}%`,
      )
    }

    // On desktop the panel floats above its summary, so a card high on screen
    // can open it past the top edge. Pull it back in.
    if (panel.getBoundingClientRect().top < 0) {
      panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [openPanel])

  // Anywhere else, or Escape: a floating panel that only closes from its own
  // summary is a panel you have to hunt for.
  useEffect(() => {
    if (!openPanel && openInfo === null) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement
      if (openPanel && !target.closest('.services-disclosure')) closePanel(openPanel)
      // The note lives inside the add-on row, so a press anywhere else closes it
      // too. It used to stay open until you pressed its own button again.
      if (!target.closest('.services-upsell')) setOpenInfo(null)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (openPanel) closePanel(openPanel)
      setOpenInfo(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [openPanel, openInfo, closePanel])

  // The tier switcher is the shared <SegmentedControl>; it owns the arrow keys
  // and the roving focus, this only maps its string ids back to the index.
  const tierItems = useMemo(
    () =>
      PACKAGES.map(i => ({
        id: String(i),
        label: t(`services.packages.${i}.name`),
        badge: i === FEATURED ? t(`services.packages.${i}.badge`) : undefined,
        accent: i === FEATURED,
      })),
    [t],
  )
  const handleTierChange = useCallback((id: string) => setActiveTier(Number(id)), [])

  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ...PACKAGES.map(i => ({
          '@type': 'Service',
          name: t(`services.packages.${i}.name`),
          description: t(`services.packages.${i}.for_who`),
          provider: { '@id': `${SITE_ORIGIN}/#paolo` },
          areaServed: 'IT',
          offers: {
            '@type': 'Offer',
            priceSpecification: {
              '@type': 'PriceSpecification',
              minPrice: MIN_PRICE[i],
              priceCurrency: 'EUR',
              valueAddedTaxIncluded: false,
            },
          },
        })),
      ],
    }),
    [t],
  )

  return (
    <div className="services-page">
      <Seo routeKey="services" extraJsonLd={jsonLd} />
      {/* A div, not a second <main>: the app shell already provides the one main landmark. */}
      <div className="services-inner">
        <header className="services-hero">
          <h1>{t('services.hero.title')}</h1>
          <p className="services-promise">
            {t('services.hero.subtitle')}{' '}
            <a
              href={getMailtoUrl(t('services.custom.mail_subject'))}
              className="services-promise-link"
            >
              {t('services.hero.subtitle_link')}
            </a>
          </p>
        </header>

        <section className="services-section" aria-labelledby="services-packages-title">
          {/* The tabs carry the heading's job visually — the three names and
              prices are right there — so it stays for screen readers only. */}
          <h2 id="services-packages-title" className="sr-only">
            {t('services.packages.title')}
          </h2>

          {/* services-tab-<i> controls services-panel-<i>; hidden from 1024px up
              (Services.css), where the three cards sit side by side. */}
          <SegmentedControl
            className="services-tabs"
            idPrefix="services"
            panelId={id => `services-panel-${id}`}
            surface="dark"
            fill
            aria-label={t('services.tabs.aria')}
            items={tierItems}
            value={String(activeTier)}
            onChange={handleTierChange}
          />

          <div className="services-packages">
            {PACKAGES.map(i => {
              const on = HAS_UPSELL[i] && Boolean(withUpsell[i])
              // A <div>, not an <article>: role="tabpanel" is not allowed on an
              // element that already carries an implicit role, and it silently
              // replaced the article semantics anyway.
              return (
                <div
                  key={i}
                  id={`services-panel-${i}`}
                  role="tabpanel"
                  aria-labelledby={`services-tab-${i}`}
                  data-active={i === activeTier}
                  // Flipping the add-on on adds this attribute, which is what
                  // fires the price's one-shot bump — no state, no timer.
                  data-upsell={on || undefined}
                  className={`services-card${i === FEATURED ? ' services-card--featured' : ''}`}
                >
                  {/* Desktop only: below 1024px the same pill rides the tier tab,
                      which is the control you are actually looking at there. */}
                  {i === FEATURED && (
                    <span className="services-card-badge" aria-hidden="true">
                      {t(`services.packages.${i}.badge`)}
                    </span>
                  )}

                  <h3 className="services-card-name">{t(`services.packages.${i}.name`)}</h3>

                  <p className="services-card-price">
                    <PriceRoll
                      value={t(`services.packages.${i}.${on ? 'price_with_upsell' : 'price'}`)}
                    />
                  </p>

                  <p className="services-card-for">{t(`services.packages.${i}.for_who`)}</p>

                  {/* Right after the copy that explains the tier, so the switch reads as
                      an addition to it rather than an interruption of it. */}
                  {HAS_UPSELL[i] && (
                    <div className="services-upsell" data-on={on || undefined}>
                      {/* The switch and the info button are siblings, not nested:
                          a <button> inside the <label> would toggle the price
                          every time you asked what the add-on actually is. */}
                      <label className="services-upsell-toggle">
                        <input
                          type="checkbox"
                          className="services-upsell-input"
                          checked={on}
                          onChange={e =>
                            setWithUpsell(prev => ({ ...prev, [i]: e.target.checked }))
                          }
                        />
                        <span className="services-upsell-switch" aria-hidden="true" />
                        <span className="services-upsell-text">
                          {t(`services.packages.${i}.upsell.title`)}
                        </span>
                      </label>
                      <span className="services-upsell-price">
                        {t(`services.packages.${i}.upsell.price`)}
                      </span>
                      <button
                        type="button"
                        className="services-upsell-info tap-44"
                        aria-expanded={openInfo === i}
                        aria-controls={`upsell-note-${i}`}
                        onClick={() => setOpenInfo(prev => (prev === i ? null : i))}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                          />
                          <path
                            d="M12 11v5"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                          />
                          <circle cx="12" cy="7.9" r="1.05" fill="currentColor" />
                        </svg>
                        <span className="sr-only">{t('services.upsell_info')}</span>
                      </button>
                      {openInfo === i && (
                        <p id={`upsell-note-${i}`} className="services-upsell-note">
                          {renderRichText(t(`services.packages.${i}.upsell.body`))}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Everything that is scope rather than decision: the full
                      inclusions, the exclusions, the delivery facts and the
                      case study that backs the price. */}
                  <details
                    className="services-disclosure services-disclosure--inline"
                    open={openPanel === `more-${i}` || closingPanel === `more-${i}`}
                    data-closing={closingPanel === `more-${i}` || undefined}
                  >
                    <summary
                      className="services-disclosure-summary"
                      onClick={event => togglePanel(`more-${i}`, event)}
                    >
                      <span className="services-disclosure-label">{t('services.card_more')}</span>
                      <span className="services-disclosure-icon" aria-hidden="true" />
                    </summary>
                    <div
                      className="services-disclosure-body"
                      data-panel={`more-${i}`}
                      onAnimationEnd={event => handlePanelAnimationEnd(`more-${i}`, event)}
                    >
                      {/* Side by side, because the two lists only mean something
                          against each other: read alone, "cosa non include"
                          sounds like a warning instead of a boundary. */}
                      <div className="services-scope">
                        <div className="services-scope-col">
                          <Eyebrow variant="meta" className="services-scope-title">
                            {t('services.scope_included')}
                          </Eyebrow>
                          <ul className="services-card-list">
                            {INCLUDES[i].map(n => (
                              <li key={n}>
                                {renderRichText(t(`services.packages.${i}.includes.${n}`))}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="services-scope-col services-scope-col--out">
                          <Eyebrow variant="meta" className="services-scope-title">
                            {t('services.scope_excluded')}
                          </Eyebrow>
                          <ul className="services-card-list services-card-list--minus">
                            {EXCLUDES[i].map(n => (
                              <li key={n}>{t(`services.packages.${i}.excludes.${n}`)}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      {i === 2 && (
                        <LangLink to="/art" className="services-inline-link">
                          {t('services.packages.2.upsell.link')} →
                        </LangLink>
                      )}
                    </div>
                  </details>

                  {/* Delivery, revisions, effort and support sat at the bottom of
                      the scope panel, where a question about *when* had to be
                      answered by scrolling past what. Their own summary. */}
                  <details
                    className="services-disclosure services-disclosure--inline"
                    open={openPanel === `timings-${i}` || closingPanel === `timings-${i}`}
                    data-closing={closingPanel === `timings-${i}` || undefined}
                  >
                    <summary
                      className="services-disclosure-summary"
                      onClick={event => togglePanel(`timings-${i}`, event)}
                    >
                      <span className="services-disclosure-label">
                        {t('services.card_timings')}
                      </span>
                      <span className="services-disclosure-icon" aria-hidden="true" />
                    </summary>
                    <div
                      className="services-disclosure-body"
                      data-panel={`timings-${i}`}
                      onAnimationEnd={event => handlePanelAnimationEnd(`timings-${i}`, event)}
                    >
                      <dl className="services-card-facts">
                        <div>
                          <Eyebrow as="dt" variant="quiet">
                            {t(`services.packages.${i}.timeline_label`)}
                          </Eyebrow>
                          <dd>{t(`services.packages.${i}.timeline_value`)}</dd>
                        </div>
                        <div>
                          <Eyebrow as="dt" variant="quiet">
                            {t(`services.packages.${i}.revisions_label`)}
                          </Eyebrow>
                          <dd>{t(`services.packages.${i}.revisions_value`)}</dd>
                        </div>
                        <div>
                          <Eyebrow as="dt" variant="quiet">
                            {t(`services.packages.${i}.effort_label`)}
                          </Eyebrow>
                          <dd>{t(`services.packages.${i}.effort_value`)}</dd>
                        </div>
                        <div>
                          <Eyebrow as="dt" variant="quiet">
                            {t(`services.packages.${i}.support_label`)}
                          </Eyebrow>
                          <dd>{t(`services.packages.${i}.support_value`)}</dd>
                        </div>
                      </dl>
                    </div>
                  </details>

                  <a
                    className="services-card-cta"
                    href={getMailtoUrl(
                      t(`services.packages.${i}.mail_subject`),
                      t(`services.packages.${i}.mail_body`),
                    )}
                  >
                    <Button
                      variant={i === FEATURED ? 'match-light' : 'outline-light'}
                      size="md"
                      showHighlight={i === FEATURED}
                      trackingLabel={`services-cta-${i}`}
                    >
                      {t(`services.packages.${i}.cta`)}
                    </Button>
                  </a>
                </div>
              )
            })}
          </div>
        </section>

        <section className="services-section" aria-labelledby="services-process-title">
          <h2 id="services-process-title">{t('services.process.title')}</h2>
          <ol className="services-process">
            {PROCESS_STEPS.map(i => (
              <li key={i}>
                <span className="services-process-num" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p className="services-process-title">{t(`services.process.${i}.title`)}</p>
                <p className="services-process-body">{t(`services.process.${i}.body`)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Terms and glossary were separate sections with their own headings
            and type treatments. One section, one treatment, one rhythm. */}
        <section
          className="services-section services-section--faq"
          aria-labelledby="services-details-title"
        >
          <h2 id="services-details-title">{t('services.details.title')}</h2>
          <div className="services-accordion">
            {TERMS.map(i => (
              <details key={`t${i}`} className="services-disclosure">
                <summary className="services-disclosure-summary">
                  <span className="services-disclosure-label">{t(`services.terms.${i}.q`)}</span>
                  <span className="services-disclosure-icon" aria-hidden="true" />
                </summary>
                <div className="services-disclosure-body">
                  <p>{renderRichText(t(`services.terms.${i}.a`))}</p>
                  {i === GDPR_TERM && (
                    <LangLink to="/privacy" className="services-inline-link">
                      {t('footer.legal.privacy')} →
                    </LangLink>
                  )}
                </div>
              </details>
            ))}
            {GLOSSARY.map(i => (
              <details key={`g${i}`} className="services-disclosure">
                <summary className="services-disclosure-summary">
                  <span className="services-disclosure-label">
                    {t(`services.glossary.${i}.term`)}
                  </span>
                  <span className="services-disclosure-icon" aria-hidden="true" />
                </summary>
                <div className="services-disclosure-body">
                  <p>{renderRichText(t(`services.glossary.${i}.body`))}</p>
                </div>
              </details>
            ))}
          </div>
        </section>
      </div>
      <Footer />
    </div>
  )
})

Services.displayName = 'Services'

export default Services
