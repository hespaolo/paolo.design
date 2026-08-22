import { memo, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { gsap } from '../../utils/gsapScroll'
import { useI18n } from '../../i18n'
import TriptychCard, { type TriptychVariant } from './TriptychCard'
import './WhoAmISection.css'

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
  const [isVisible, setIsVisible] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const cards = useMemo(
    () =>
      CARDS.map(c => ({
        ...c,
        heading: t(`home.about.cards.${c.variant}.heading`),
        back: t(`home.about.cards.${c.variant}.back`),
        imageAlt: t(`home.about.cards.${c.variant}.imageAlt`),
        chips: readChips(t, c.variant),
      })),
    [t],
  )

  // The only scroll-coupled motion left: a zoom reveal on the container as the
  // section comes up. The cards used to be panned horizontally by vertical
  // scroll on mobile — that fought the tap-to-flip gesture (you were aiming at
  // a moving target while scrolling), so the track is now the plain scroll-snap
  // carousel that desktop already used.
  useEffect(() => {
    const section = sectionRef.current
    const container = containerRef.current
    if (!section || !container || reduce) return

    const ctx = gsap.context(() => {
      gsap.to(container, {
        /* The reveal has a floor now, and the floor is an accessibility one.

           It used to open at opacity 0.12 and scale 0.85. That state is not
           only measured by Lighthouse, it is on screen: the section spends the
           first half of its travel up the viewport with the headline at 1.3:1
           against the page — unreadable — and the three carousel dots shrunk
           from 26px to 22, under the WCAG 2.5.8 target floor.

           0.80 is where the smallest text in the block (.whoami-hint, at
           --dt-color-semantic-text-secondary) clears 4.5:1 on the cream — 0.75
           measured 4.28, which is close enough to fail;
           0.94 is where a 26px dot is still 24px. The zoom is smaller than it
           was, and it is the whole of what a scroll reveal is allowed to be. */
        keyframes: {
          '0%': { opacity: 0.8, scale: 0.94 },
          '55%': { opacity: 0.86, scale: 0.96 },
          '90%': { opacity: 1, scale: 1 },
          '100%': { opacity: 1, scale: 1 },
          easeEach: 'none',
        },
        ease: 'none',
        duration: 1,
        scrollTrigger: {
          trigger: section,
          start: 'top bottom',
          // Ends where the navbar anchor drops you: with 'bottom bottom' the
          // reveal was only ~58% done at that point, so jumping here from the
          // menu left the whole section washed out at opacity 0.18.
          end: 'top top+=80',
          // true, not a number: a numeric scrub smooths the animation over that
          // many seconds, so on a flick the fade trails the finger by 0.4s and
          // you scroll through washed-out content that catches up afterwards.
          // Locked to scroll position it can never lag.
          scrub: true,
          onUpdate: st => setIsVisible(st.progress > 0.62),
        },
      })
    }, section)

    return () => ctx.revert()
  }, [reduce, cards])

  // Desktop / reduced-motion carousel: active dot follows the native scroll.
  useEffect(() => {
    const root = scrollRef.current
    if (!root) return

    const observer = new IntersectionObserver(
      entries => {
        const best = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!best) return
        const idx = cardRefs.current.findIndex(el => el === best.target)
        if (idx >= 0) setActiveIndex(idx)
      },
      { root, threshold: [0.55, 0.75, 0.9] },
    )

    cardRefs.current.forEach(el => {
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  const goToCard = useCallback((idx: number) => {
    const el = cardRefs.current[idx]
    if (el) el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [])

  return (
    <section
      ref={sectionRef}
      id="about-section"
      className="whoami-section section-base"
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
          </div>

          <p className="whoami-hint">{t('home.about.tap_hint')}</p>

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
                ref={el => {
                  cardRefs.current[i] = el
                }}
                variant={c.variant}
                heading={c.heading}
                imageSrc={c.imageSrc}
                imageAlt={c.imageAlt}
                chips={c.chips}
                back={c.back}
                openLabel={t('home.about.flip_open.aria').replace(
                  '{name}',
                  c.heading.replace('\n', ' '),
                )}
                backLabel={t('home.about.flip_back')}
                moreLabel={t('home.about.more_link')}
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
                  className="whoami-dot tap-44"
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
