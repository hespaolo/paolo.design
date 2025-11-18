import { memo, useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import './WhoAmISection.css'

interface CircleItem {
  label: string
  icon?: string
}

interface WhoAmISectionProps {
  designItems?: CircleItem[]
  itItems?: CircleItem[]
}

const defaultDesignItems: CircleItem[] = [
  { label: 'UI/UX Design' },
  { label: '3D Design' },
  { label: 'Brand Identity' },
  { label: 'Visual Design' },
  { label: 'Typography' },
  { label: 'Color Theory' },
  { label: 'Layout Design' },
  { label: 'Prototyping' },
]

const defaultItItems: CircleItem[] = [
  { label: 'Web Development' },
  { label: 'React' },
  { label: 'Three.js' },
  { label: 'TypeScript' },
  { label: 'Frontend Architecture' },
  { label: 'Performance Optimization' },
  { label: 'API Integration' },
  { label: 'Code Quality' },
]

const WhoAmISection = memo(({ 
  designItems = defaultDesignItems,
  itItems = defaultItItems 
}: WhoAmISectionProps) => {
  const sectionRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  
  // Use Framer Motion's scroll tracking
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start']
  })

  // Transform scroll progress to horizontal movement (swipe left)
  // As scroll increases, circles move left (negative translateX)
  // Starting from a positive offset to position circles more to the right initially
  // Circles stay in place until 20% scroll, then move left
  const designCircleX = useTransform(scrollYProgress, [0, 0.2, 1], [400, 400, -400])
  const itCircleX = useTransform(scrollYProgress, [0, 0.2, 1], [400, 400, -400])
  
  // Opacity based on scroll position - fade in and out smoothly
  const opacity = useTransform(scrollYProgress, [0, 0.15, 0.85, 1], [0, 1, 1, 0])
  
  // Scale effect for depth
  const scale = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0.9, 1, 1, 0.95])

  // Intersection Observer for initial visibility
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting)
      },
      { threshold: 0.1 }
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

  return (
    <section 
      ref={sectionRef}
      className="whoami-section"
      aria-labelledby="whoami-title"
    >
      <div className="whoami-container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="whoami-header"
        >
          <h2 id="whoami-title" className="whoami-title">
            WHO AM I?
          </h2>
          <p className="whoami-subtitle">
            Half nerd, half designer.<br />
            100% into creating stories.
          </p>
        </motion.div>

        <motion.div 
          className="whoami-circles-container"
          style={{ opacity, scale }}
        >
          {/* Design Circle */}
          <motion.div
            className="whoami-circle whoami-circle-design"
            style={{ x: designCircleX }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={isVisible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
          >
            <div className="whoami-circle-label">DESIGN</div>
            <div className="whoami-circle-content">
              <div className="whoami-circle-content-inner">
                {designItems.map((item, index) => (
                  <div 
                    key={`design-${index}`} 
                    className="whoami-circle-item"
                  >
                    {item.label}
                  </div>
                ))}
                {/* Duplicate for seamless loop */}
                {designItems.map((item, index) => (
                  <div 
                    key={`design-dup-${index}`} 
                    className="whoami-circle-item"
                  >
                    {item.label}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* IT Circle */}
          <motion.div
            className="whoami-circle whoami-circle-it"
            style={{ x: itCircleX }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={isVisible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.6, delay: 0.5, ease: 'easeOut' }}
          >
            <div className="whoami-circle-label">IT</div>
            <div className="whoami-circle-content">
              <div className="whoami-circle-content-inner">
                {itItems.map((item, index) => (
                  <div 
                    key={`it-${index}`} 
                    className="whoami-circle-item"
                  >
                    {item.label}
                  </div>
                ))}
                {/* Duplicate for seamless loop */}
                {itItems.map((item, index) => (
                  <div 
                    key={`it-dup-${index}`} 
                    className="whoami-circle-item"
                  >
                    {item.label}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
})

WhoAmISection.displayName = 'WhoAmISection'

export default WhoAmISection

