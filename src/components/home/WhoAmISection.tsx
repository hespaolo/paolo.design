import { memo, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useI18n } from '../../i18n'
import TriptychCard, { type TriptychVariant } from './TriptychCard'
import './WhoAmISection.css'

type CardSpec = {
  variant: TriptychVariant
  imageSrc: string
}

const CARDS: ReadonlyArray<CardSpec> = [
  { variant: 'designer', imageSrc: '/matchprojects/1paolofrassato/vertical-pfp-linkedin.webp' },
  { variant: 'nerd', imageSrc: '/about/nerd.jpg' },
  { variant: 'storyteller', imageSrc: '/about/storyteller.jpg' },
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
  const sectionRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Array<HTMLElement | null>>([null, null, null])
  const [isVisible, setIsVisible] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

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

  useEffect(() => {
    const node = sectionRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const root = scrollRef.current
    if (!root) return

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
      <div className="whoami-container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="whoami-header"
        >
          <p className="whoami-eyebrow" id="about-title">
            {t('home.about.title')}
          </p>
          <h2 className="whoami-headline">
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
        </motion.div>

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
            />
          ))}
        </motion.div>

        <div className="whoami-dots" role="tablist" aria-label={t('home.about.region.aria')}>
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
    </section>
  )
})

WhoAmISection.displayName = 'WhoAmISection'

export default WhoAmISection
