import { memo, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { gsap, ScrollTrigger } from '../../utils/gsapScroll'
import { useI18n } from '../../i18n'
import { smoothScrollTo } from '../../utils/smoothScroll'
import TriptychCard, { type TriptychVariant } from './TriptychCard'
import './WhoAmISection.css'

// Mobile pan window (mobile only): while the section is pinned, vertical scroll
// progress drives the card track horizontally from card 0 to card 2. Engage
// (pin start) sits at ≈100/260 = 0.385 with the taller mobile track; we start
// the pan just after so the first card rests centred, and finish just before
// the pin releases so the last card rests too.
const PAN_START = 0.44
const PAN_END = 0.94

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n)

type CardSpec = {
  variant: TriptychVariant
  imageSrc: string
}

const CARDS: ReadonlyArray<CardSpec> = [
  { variant: 'designer', imageSrc: '/matchprojects/1paolofrassato/vertical-pfp-linkedin.webp' },
  { variant: 'nerd', imageSrc: '/about/nerd.webp' },
  { variant: 'storyteller', imageSrc: '/about/storyteller.webp' },
]

const gridMotionVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12, delayChildren: 0.15 },
  },
}

function readChips(t: (k: string) => string, variant: TriptychVariant): string[] {
  const out: string[] = []
  for (let i = 0; i < 8; i++) {
    const key = `home.about.cards.${variant}.chips.${i}`
    const v = t(key)
    if (v && v !== key) out.push(v)
  }
  return out
}

const WhoAmISection = memo(() => {
  const { t } = useI18n()
  const reduce = useReducedMotion()
  const sectionRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Array<HTMLElement | null>>([null, null, null])
  // The pan-mode ScrollTrigger, kept for goToCard's scroll-position math.
  const panTriggerRef = useRef<ScrollTrigger | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches,
  )

  // Scroll-driven horizontal pan is mobile-only; on reduced motion we keep the
  // native swipe carousel (the CSS pin is also disabled there).
  const lastIndex = CARDS.length - 1
  const panActive = isMobile && !reduce

  const cards = useMemo(
    () =>
      CARDS.map((c) => ({
        ...c,
        eyebrow: t(`home.about.cards.${c.variant}.eyebrow`),
        sideLabel: t(`home.about.cards.${c.variant}.sideLabel`),
        heading: t(`home.about.cards.${c.variant}.heading`),
        imageAlt: t(`home.about.cards.${c.variant}.imageAlt`),
        chips: readChips(t, c.variant),
      })),
    [t],
  )

  // Track the breakpoint live so rotating a tablet flips behaviour cleanly.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(max-width: 1023px)')
    const onChange = () => setIsMobile(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // All scroll-coupled motion runs on GSAP ScrollTrigger. One scrubbed
  // timeline per mode, rebuilt when the breakpoint flips or the locale changes
  // (content heights shift). The trigger geometry mirrors the previous
  // framer-motion offset ['start end', 'end end']: progress 0 with the section
  // top at the viewport bottom, ≈0.57 (desktop track) when the CSS pin
  // engages, 1 when it releases.
  //
  // Desktop: pinned zoom reveal — the container goes faint/small → full as the
  // pin engages. Mobile pan: vertical scroll drives the card track
  // horizontally; `scrub` adds catch-up smoothing and `snap` settles the
  // scroll on the nearest card when the finger lifts (the magnet step).
  useEffect(() => {
    const section = sectionRef.current
    const container = containerRef.current
    const grid = scrollRef.current
    if (!section || !container || !grid || reduce) return

    const ctx = gsap.context(() => {
      if (panActive) {
        const panSpan = PAN_END - PAN_START
        const seg = panSpan / lastIndex
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: 0.45,
            // re-runs the function-based `x` below on resize/rotate, replacing
            // the previous ResizeObserver + maxX state
            invalidateOnRefresh: true,
            snap: {
              snapTo: (p) =>
                p < PAN_START - 0.02 || p > PAN_END + 0.02
                  ? p // outside the pan window: no magnet
                  : PAN_START + Math.round((p - PAN_START) / seg) * seg,
              duration: { min: 0.2, max: 0.5 },
              ease: 'power3.out',
              delay: 0.08,
              directional: false, // settle on the NEAREST card, not the next one ahead
              // judge by where the scroll actually RESTS, not a velocity
              // projection — flicks would otherwise overshoot the pan window
              // entirely and slam to the section edges
              inertia: false,
            },
            onUpdate: (st) => {
              setIsVisible(st.progress > 0.34)
              setActiveIndex(Math.round(clamp01((st.progress - PAN_START) / panSpan) * lastIndex))
            },
          },
        })
        // Fade in early so the pan window starts fully legible
        tl.to(container, {
          keyframes: {
            '0%': { opacity: 0.25 },
            '6%': { opacity: 0.25 },
            '28%': { opacity: 1 },
            '100%': { opacity: 1 },
            easeEach: 'none',
          },
          ease: 'none',
          duration: 1,
        }, 0)
        // Card track travel: first card centred → last card centred (both share
        // an offsetParent, so the offsetLeft gap is the exact distance)
        tl.fromTo(grid, { x: 0 }, {
          x: () => {
            const first = cardRefs.current[0]
            const last = cardRefs.current[lastIndex]
            return first && last ? -Math.max(0, last.offsetLeft - first.offsetLeft) : 0
          },
          ease: 'none',
          duration: panSpan,
        }, PAN_START)
        panTriggerRef.current = tl.scrollTrigger ?? null
      } else {
        gsap.to(container, {
          keyframes: {
            '0%': { opacity: 0.12, scale: 0.85 },
            '55%': { opacity: 0.18, scale: 0.85 },
            '90%': { opacity: 1, scale: 1 },
            '100%': { opacity: 1, scale: 1 },
            easeEach: 'none',
          },
          ease: 'none',
          duration: 1,
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: 0.4,
            onUpdate: (st) => setIsVisible(st.progress > 0.62),
          },
        })
      }
    }, section)

    return () => {
      panTriggerRef.current = null
      ctx.revert()
    }
  }, [panActive, reduce, lastIndex, cards])

  // Desktop / reduced-motion carousel: active dot follows the native scroll.
  useEffect(() => {
    const root = scrollRef.current
    if (panActive || !root) return

    const observer = new IntersectionObserver(
      (entries) => {
        const best = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!best) return
        const idx = cardRefs.current.findIndex((el) => el === best.target)
        if (idx >= 0) setActiveIndex(idx)
      },
      { root, threshold: [0.55, 0.75, 0.9] },
    )

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [panActive])

  const goToCard = useCallback(
    (idx: number) => {
      // In pan mode the track doesn't scroll — drive the window to the scroll
      // position whose progress centres this card, and the pan follows.
      const st = panTriggerRef.current
      if (panActive && st) {
        const p = PAN_START + (idx / lastIndex) * (PAN_END - PAN_START)
        smoothScrollTo(st.start + p * (st.end - st.start), { duration: 650 })
        return
      }
      const el = cardRefs.current[idx]
      if (el) el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    },
    [panActive, lastIndex],
  )

  return (
    <section
      ref={sectionRef}
      id="about-section"
      className={`whoami-section section-base${panActive ? ' is-pan' : ''}`}
      aria-labelledby="about-title"
    >
      <div className="whoami-sticky">
        {/* GSAP owns this element's opacity/scale. Under reduced motion no
            trigger is created (and the CSS pin is disabled), so it renders
            fully opaque and unscaled. */}
        <div className="whoami-container" ref={containerRef}>
        <div className="whoami-header">
          <h2 className="whoami-headline" id="about-title">
            <span className="whoami-headline-line">{t('home.about.headline.line1')}</span>
            <span className="whoami-headline-line">{t('home.about.headline.line2')}</span>
          </h2>
          <p className="whoami-tag">
            {(() => {
              const parts = t('home.about.tag').split('\n')
              return parts.map((line, i) => (
                <span
                  key={i}
                  className={i === parts.length - 1 ? 'whoami-tag-accent' : undefined}
                >
                  {line}
                  {i < parts.length - 1 ? '\n' : null}
                </span>
              ))
            })()}
          </p>
        </div>

        <motion.div
          ref={scrollRef}
          className="whoami-grid"
          role="region"
          aria-label={t('home.about.region.aria')}
          tabIndex={0}
          variants={gridMotionVariants}
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
        >
          {cards.map((c, i) => (
            <TriptychCard
              key={c.variant}
              ref={(el) => {
                cardRefs.current[i] = el
              }}
              variant={c.variant}
              eyebrow={c.eyebrow}
              sideLabel={c.sideLabel}
              heading={c.heading}
              imageSrc={c.imageSrc}
              imageAlt={c.imageAlt}
              chips={c.chips}
              flat={panActive}
            />
          ))}
        </motion.div>

        <div className="whoami-dots" role="group" aria-label={t('home.about.region.aria')}>
          {cards.map((c, i) => {
            const label = t('home.about.dot.aria').replace('{name}', c.heading.replace('\n', ' '))
            return (
              <button
                key={c.variant}
                type="button"
                className="whoami-dot"
                aria-label={label}
                aria-current={i === activeIndex ? 'true' : undefined}
                data-active={i === activeIndex}
                onClick={() => goToCard(i)}
              />
            )
          })}
        </div>
        </div>
      </div>
    </section>
  )
})

WhoAmISection.displayName = 'WhoAmISection'

export default WhoAmISection
