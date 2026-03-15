import { memo, useEffect, useRef, useState, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useI18n } from '../../i18n'
import { useLangNavigate } from '../../hooks/useLangNavigate'
import './WhoAmISection.css'
import './ProjectsSection.css'

const WhoAmISection = memo(() => {
  const { t } = useI18n()
  const navigate = useLangNavigate()
  const sectionRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const clickCountRef = useRef(0)
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const handleIntersectionClick = useCallback(
    (e: React.MouseEvent | React.PointerEvent) => {
      e.preventDefault()
      e.stopPropagation()
      clickCountRef.current += 1
      clearTimeout(clickTimerRef.current)

      if (clickCountRef.current >= 3) {
        clickCountRef.current = 0
        navigate('/allarme-regio')
        return
      }

      clickTimerRef.current = setTimeout(() => {
        clickCountRef.current = 0
      }, 600)
    },
    [navigate]
  )

  // Intersection Observer for initial visibility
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

  // Generate random positions for text items within circles
  const generateRandomPositions = (count: number, radius: number) => {
    return Array.from({ length: count }, () => {
      // Generate random angle and distance from center
      const angle = Math.random() * Math.PI * 2
      const distance = Math.random() * (radius * 0.4) // Keep within 40% of radius
      const x = Math.cos(angle) * distance
      const y = Math.sin(angle) * distance
      return { x, y, angle: Math.random() * 360 }
    })
  }

  // Get design and IT items
  const designItems = useMemo(() => {
    const items: string[] = []
    for (let i = 0; i < 8; i++) {
      const item = t(`home.about.items.design.${i}`)
      if (item && !item.startsWith('home.about.items.design')) {
        items.push(item)
      }
    }
    return items
  }, [t])

  const itItems = useMemo(() => {
    const items: string[] = []
    for (let i = 0; i < 8; i++) {
      const item = t(`home.about.items.it.${i}`)
      if (item && !item.startsWith('home.about.items.it')) {
        items.push(item)
      }
    }
    return items
  }, [t])

  const firstCirclePositions = useMemo(() => generateRandomPositions(designItems.length, 150), [designItems.length])
  const secondCirclePositions = useMemo(() => generateRandomPositions(itItems.length, 150), [itItems.length])

  return (
    <section
      ref={sectionRef}
      id="about-section"
      className="whoami-section section-base"
      aria-labelledby="about-title"
    >
      <div className="projects-container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="projects-header section-header"
        >
          <h2 id="about-title" className="projects-title section-title">
            {t('home.about.title')}
          </h2>
          <p className="projects-subtitle section-subtitle">{t('home.about.subtitle')}</p>
        </motion.div>
        <div className="whoami-intersecting-circles">
          <div className="whoami-circle-first">
            {designItems.map((item, index) => {
              const pos = firstCirclePositions[index]
              return (
                <div
                  key={index}
                  className="whoami-circle-text"
                  style={{
                    left: `calc(50% + ${pos.x}px)`,
                    top: `calc(50% + ${pos.y}px)`,
                    transform: `translate(-50%, -50%) rotate(${pos.angle}deg)`,
                    '--delay': index * 0.5,
                  } as React.CSSProperties}
                >
                  <span className="whoami-circle-text-content">{item}</span>
                </div>
              )
            })}
          </div>
          <div className="whoami-circle-second">
            {itItems.map((item, index) => {
              const pos = secondCirclePositions[index]
              return (
                <div
                  key={index}
                  className="whoami-circle-text"
                  style={{
                    left: `calc(50% + ${pos.x}px)`,
                    top: `calc(50% + ${pos.y}px)`,
                    transform: `translate(-50%, -50%) rotate(${pos.angle}deg)`,
                    '--delay': index * 0.5,
                  } as React.CSSProperties}
                >
                  <span className="whoami-circle-text-content">{item}</span>
                </div>
              )
            })}
          </div>
          <h6
            className="whoami-intersection-text"
            onPointerDown={handleIntersectionClick}
          >
            Paolo is here
          </h6>
        </div>
      </div>
    </section>
  )
})

WhoAmISection.displayName = 'WhoAmISection'

export default WhoAmISection
