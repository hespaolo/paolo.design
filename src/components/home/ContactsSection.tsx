import { memo, useRef, useState, useEffect, useCallback, forwardRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { gsap } from '../../utils/gsapScroll'
import { getMailtoUrl, CONTACT } from '../../config/contact'
import { trackClick } from '../../utils/analytics'
import { useI18n } from '../../i18n'
import paoloLogo from '../../assets/paolodotdesign.svg'
import Button from '../common/Button'
import './ContactsSection.css'

const COPY_FEEDBACK_MS = 2000

// Mobile shows a single centered headline that cycles through these phrases
// (home.contacts.marquee.0..3) instead of the scrolling marquees.
const MARQUEE_PHRASE_COUNT = 4
const PHRASE_CYCLE_MS = 2800

// Break a phrase before its parenthetical so "Call me (if you really have to)"
// renders on two lines in the mobile cycler. Language-safe: all locales use " (".
function renderPhraseLines(phrase: string) {
  const at = phrase.indexOf(' (')
  if (at === -1) return phrase
  return (
    <>
      {phrase.slice(0, at)}
      <br />
      <span className="contacts-cycler-paren">{phrase.slice(at + 1)}</span>
    </>
  )
}

const ContactsSection = memo(
  forwardRef<HTMLElement>((_props, ref) => {
    const { t } = useI18n()
    const internalRef = useRef<HTMLElement>(null)
    // Use external ref if provided, otherwise use internal ref
    const sectionRef = ref && typeof ref !== 'function' ? ref : internalRef
    const reduce = useReducedMotion()
    const stageRef = useRef<HTMLDivElement>(null)
    const [isVisible, setIsVisible] = useState(false)
    const [copied, setCopied] = useState(false)
    const copyTimerRef = useRef<number | null>(null)

    // Scroll-scrubbed parallax on the stage (GSAP): subtle fade + scale near the
    // section edges, full presence through the middle. Geometry mirrors the
    // previous framer offset ['start end', 'end start']. Skipped under reduced
    // motion (the stage then renders at full opacity/scale).
    useEffect(() => {
      const section = sectionRef.current
      const stage = stageRef.current
      if (!section || !stage || reduce) return
      const ctx = gsap.context(() => {
        gsap.to(stage, {
          keyframes: {
            // Ramps in early: the mobile band is no longer 150svh tall, so a 20%
            // fade-in would have kept the stage invisible for most of its scroll.
            '0%': { opacity: 0, scale: 0.95 },
            '8%': { opacity: 1 },
            '30%': { scale: 1 },
            '70%': { scale: 1 },
            '92%': { opacity: 1 },
            '100%': { opacity: 0, scale: 0.98 },
            easeEach: 'none',
          },
          ease: 'none',
          duration: 1,
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            // true, not a number: a numeric scrub smooths the animation over that
            // many seconds, so on a flick the fade trails the finger by 0.4s and
            // you scroll through washed-out content that catches up afterwards.
            // Locked to scroll position it can never lag.
            scrub: true,
          },
        })
      }, section)
      return () => ctx.revert()
    }, [reduce, sectionRef])

    // On mobile the scrolling marquees are replaced by a static, centered headline
    // that cycles through the phrases — far more legible on a small screen.
    const [isMobile, setIsMobile] = useState(
      () => typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches,
    )
    const [phraseIndex, setPhraseIndex] = useState(0)

    useEffect(() => {
      const mq = window.matchMedia('(max-width: 768px)')
      const update = () => setIsMobile(mq.matches)
      update()
      mq.addEventListener('change', update)
      return () => mq.removeEventListener('change', update)
    }, [])

    // Auto-cycle the headline only on mobile, and not under reduced-motion
    // (auto-updating text would violate the user's motion preference).
    useEffect(() => {
      if (!isMobile || reduce) return
      const id = window.setInterval(() => {
        setPhraseIndex(i => (i + 1) % MARQUEE_PHRASE_COUNT)
      }, PHRASE_CYCLE_MS)
      return () => window.clearInterval(id)
    }, [isMobile, reduce])

    // Mobile subhead: keep its natural case and break the last comma-separated
    // segment onto its own line ("No forms, no spam" / "just me").
    const subRaw = t('home.contacts.marquee.sub')
    const subSplitAt = subRaw.lastIndexOf(',')
    const subLine1 = subSplitAt >= 0 ? subRaw.slice(0, subSplitAt) : subRaw
    const subLine2 = subSplitAt >= 0 ? subRaw.slice(subSplitAt + 1).trim() : ''

    useEffect(() => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          setIsVisible(entry.isIntersecting)
        },
        { threshold: 0.1 },
      )

      if (sectionRef.current) {
        observer.observe(sectionRef.current)
      }

      return () => {
        if (sectionRef.current) {
          observer.unobserve(sectionRef.current)
        }
      }
    }, [])

    useEffect(
      () => () => {
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      },
      [],
    )

    const handleCopy = useCallback(async () => {
      try {
        await navigator.clipboard.writeText(CONTACT.email)
      } catch {
        // Clipboard API unavailable (old Safari, http) — fall back silently.
        const helper = document.createElement('textarea')
        helper.value = CONTACT.email
        document.body.appendChild(helper)
        helper.select()
        document.execCommand('copy')
        helper.remove()
      }
      trackClick('contacts-copy-email', { source: 'contacts-section' })
      setCopied(true)
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(false), COPY_FEEDBACK_MS)
    }, [])

    const handleEmailClick = useCallback(() => {
      trackClick('contacts-email', { source: 'contacts-section' })
    }, [])

    return (
      <section
        ref={sectionRef as React.RefObject<HTMLElement>}
        className="contacts-section section-base"
        id="contacts-section"
        aria-labelledby="contacts-title"
      >
        <div className="contacts-container">
          <h2 id="contacts-title" className="sr-only">
            {t('home.contacts.title')}
          </h2>

          {/* Mobile: a single centered headline that cycles through the phrases,
            with a static subhead. More legible than a scrolling marquee. */}
          {isMobile ? (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="contacts-cycler"
              aria-hidden="true"
            >
              <div className="contacts-cycler-title">
                {/* Invisible copies of every phrase, stacked in the same grid
                    cell as the visible one. The cell is as tall as the tallest
                    of them, so the black band keeps one height for the whole
                    cycle. This replaces a hard-coded two-line reservation that
                    the longest Italian phrase overflowed by a line, making the
                    section jump 34px every time it came round. */}
                {Array.from({ length: MARQUEE_PHRASE_COUNT }, (_, i) => (
                  <span key={`sizer-${i}`} className="contacts-cycler-sizer">
                    {renderPhraseLines(t(`home.contacts.marquee.${i}`))}
                  </span>
                ))}
                <AnimatePresence mode="wait">
                  <motion.span
                    key={phraseIndex}
                    className="contacts-cycler-title-text"
                    initial={reduce ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -14 }}
                    transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
                  >
                    {renderPhraseLines(t(`home.contacts.marquee.${phraseIndex}`))}
                  </motion.span>
                </AnimatePresence>
              </div>
              <p className="contacts-cycler-sub section-subtitle">
                {subLine1}
                {subLine2 && (
                  <>
                    <br />
                    {subLine2}
                  </>
                )}
              </p>
            </motion.div>
          ) : (
            /* Desktop: counter-spinning marquees, phrases alternated with the white logo */
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="contacts-marquees"
              aria-hidden="true"
            >
              <div className="contacts-marquee contacts-marquee--title">
                <div className="contacts-marquee-track">
                  {[0, 1].map(half => (
                    <span key={half} className="contacts-marquee-half">
                      {[0, 1, 2, 3].map(i => (
                        <span key={i} className="contacts-marquee-item">
                          <span className="contacts-marquee-text">
                            {t(`home.contacts.marquee.${i}`)}
                          </span>
                          <img
                            src={paoloLogo}
                            alt=""
                            className="contacts-marquee-logo"
                            loading="eager"
                            decoding="async"
                          />
                        </span>
                      ))}
                    </span>
                  ))}
                </div>
              </div>
              <div className="contacts-marquee contacts-marquee--sub">
                <div className="contacts-marquee-track contacts-marquee-track--reverse">
                  {[0, 1].map(half => (
                    <span key={half} className="contacts-marquee-half">
                      {[0, 1, 2, 3].map(i => (
                        <span key={i} className="contacts-marquee-item">
                          <span className="contacts-marquee-text">
                            {t('home.contacts.marquee.sub')}
                          </span>
                          <img
                            src={paoloLogo}
                            alt=""
                            className="contacts-marquee-logo"
                            loading="eager"
                            decoding="async"
                          />
                        </span>
                      ))}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          <div className="contacts-stage" ref={stageRef}>
            {/* One primary control: send an email, or copy the address */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
            >
              <div className="contacts-split-wrap">
                <span className="contacts-split-halo" aria-hidden="true" />
                <div className="contacts-split">
                  <a
                    href={getMailtoUrl()}
                    className="contacts-split-main"
                    onClick={handleEmailClick}
                  >
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M22 6L12 13L2 6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>{t('common.cta.email')}</span>
                  </a>
                  <button
                    type="button"
                    className={`contacts-split-copy${copied ? ' is-copied' : ''}`}
                    onClick={handleCopy}
                    aria-label={copied ? t('home.contacts.copied') : t('home.contacts.copy')}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={copied ? 'copied' : 'copy'}
                        className="contacts-split-copy-icon"
                        initial={reduce ? false : { y: 10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={reduce ? undefined : { y: -10, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                      >
                        {copied ? (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        ) : (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <rect x="9" y="9" width="13" height="13" rx="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                          </svg>
                        )}
                      </motion.span>
                    </AnimatePresence>
                  </button>
                </div>
                <AnimatePresence>
                  {copied && (
                    <motion.span
                      className="contacts-copied-pill"
                      initial={reduce ? false : { opacity: 0, y: 6, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      aria-hidden="true"
                    >
                      {t('home.contacts.copied')}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
            <span className="sr-only" aria-live="polite">
              {copied ? t('home.contacts.copied') : ''}
            </span>

            {/* Socials */}
            <motion.div
              className="contacts-socials"
              initial={{ opacity: 0, y: 16 }}
              animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{ duration: 0.6, delay: 0.35, ease: 'easeOut' }}
            >
              <motion.a
                href={CONTACT.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="contacts-button-link"
                aria-label="Instagram"
                whileHover={reduce ? undefined : { y: -4 }}
                whileTap={reduce ? undefined : { scale: 0.94 }}
              >
                <Button
                  variant="circle"
                  size="sm"
                  trackingLabel="contacts-instagram"
                  aria-label="Instagram"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <rect
                      x="2"
                      y="2"
                      width="20"
                      height="20"
                      rx="5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M16 11.37C16.1234 12.2022 15.9813 13.0522 15.5938 13.799C15.2063 14.5458 14.5932 15.1514 13.8416 15.5297C13.0901 15.9079 12.2385 16.0396 11.4078 15.9059C10.5771 15.7723 9.80976 15.3801 9.21484 14.7852C8.61992 14.1902 8.22768 13.4229 8.09402 12.5922C7.96035 11.7615 8.09202 10.9099 8.47028 10.1584C8.84854 9.40685 9.45414 8.79374 10.2009 8.40624C10.9477 8.01874 11.7977 7.87659 12.63 8C13.4789 8.12588 14.2649 8.52146 14.8717 9.1283C15.4785 9.73514 15.8741 10.5211 16 11.37Z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" />
                  </svg>
                </Button>
              </motion.a>

              <motion.a
                href={CONTACT.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="contacts-button-link"
                aria-label="LinkedIn"
                whileHover={reduce ? undefined : { y: -4 }}
                whileTap={reduce ? undefined : { scale: 0.94 }}
              >
                <Button
                  variant="circle"
                  size="sm"
                  trackingLabel="contacts-linkedin"
                  aria-label="LinkedIn"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <rect
                      x="2"
                      y="9"
                      width="4"
                      height="12"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx="4"
                      cy="4"
                      r="2"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </Button>
              </motion.a>

              <motion.a
                href="/cv-download/CV-PaoloFrassato-ENG.pdf"
                download
                className="contacts-button-link"
                whileHover={reduce ? undefined : { y: -4 }}
                whileTap={reduce ? undefined : { scale: 0.94 }}
              >
                <Button variant="outline-light" size="sm" trackingLabel="contacts-download-cv">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M7 10L12 15L17 10"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12 15V3"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{t('footer.misc.download_cv')}</span>
                </Button>
              </motion.a>
            </motion.div>
          </div>
        </div>
      </section>
    )
  }),
)

ContactsSection.displayName = 'ContactsSection'

export default ContactsSection
