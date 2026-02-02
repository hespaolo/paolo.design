import { memo, useRef, useState, useEffect, useCallback } from 'react'
import { motion, useScroll, useTransform, useAnimation } from 'framer-motion'
import { useI18n } from '../../i18n'
import { useExpansion } from '../../contexts/ExpansionContext'
import matchItemsData from '../../data/matchItems.json'
import ExpandedProjectView from '../match/ExpandedProjectView'
import type { SwipeItem } from '../match/SwipeTinder'
import { buildSwipeItem } from '../../utils/buildSwipeItem'
import './ProjectsSection.css'

interface MatchItem {
  id: number
  year: number
  disabled?: boolean
  company: string
  companyLink: string
  imageUrls: string[]
}

const matchItems = matchItemsData as MatchItem[]

// Web/app projects for carousel (ordered: nobs kiosk, nobs 3d, myContemporary, chess 3d, orologiaioeorafa)
const WEBSITE_PROJECT_IDS = [3, 8, 12, 13, 14]
// Design/video/other projects for bento grid (includes b-wave, AquaNexus now)
const OTHER_PROJECT_IDS = [2, 4, 6, 7, 9, 10, 11]

// Filter and sort to preserve the order specified in WEBSITE_PROJECT_IDS
const websiteMatchProjects = WEBSITE_PROJECT_IDS
  .map(id => matchItems.find(item => item.id === id))
  .filter((item): item is MatchItem => item !== undefined)
const otherProjects = matchItems.filter(item => OTHER_PROJECT_IDS.includes(item.id))

// Helper to encode image URLs with spaces
const encodeImageUrl = (url: string) => {
  // Split the path to only encode the filename part
  const parts = url.split('/')
  const filename = parts.pop() || ''
  const encodedFilename = encodeURIComponent(filename)
  return [...parts, encodedFilename].join('/')
}

const ProjectsSection = memo(() => {
  const { t } = useI18n()
  const { setIsExpanded } = useExpansion()
  const sectionRef = useRef<HTMLDivElement>(null)
  const carouselRef = useRef<HTMLDivElement>(null)
  const carouselTrackRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [carouselWidth, setCarouselWidth] = useState(0)
  const [cardScrollAmount, setCardScrollAmount] = useState(360)
  const [currentX, setCurrentX] = useState(0)
  const [selectedProject, setSelectedProject] = useState<SwipeItem | null>(null)
  const controls = useAnimation()

  useEffect(() => {
    setIsExpanded(selectedProject !== null)
  }, [selectedProject, setIsExpanded])
  
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start']
  })

  const opacity = useTransform(scrollYProgress, [0, 0.15, 0.85, 1], [0, 1, 1, 0])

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

  // Calculate carousel scroll width and card scroll amount
  const calculateScrollAmount = useCallback(() => {
    if (carouselRef.current && carouselTrackRef.current) {
      const scrollWidth = carouselRef.current.scrollWidth
      const clientWidth = carouselRef.current.clientWidth
      setCarouselWidth(scrollWidth - clientWidth)
      
      // Calculate exact scroll amount for one card
      const firstCard = carouselTrackRef.current.querySelector('.carousel-card') as HTMLElement
      if (firstCard) {
        const cardRect = firstCard.getBoundingClientRect()
        const cardWidth = cardRect.width
        
        // Get computed gap from CSS
        const trackStyles = window.getComputedStyle(carouselTrackRef.current)
        const gap = parseFloat(trackStyles.gap) || 0
        
        setCardScrollAmount(cardWidth + gap)
      }
    }
  }, [])

  useEffect(() => {
    if (isVisible) {
      calculateScrollAmount()
      
      // Recalculate on window resize to handle responsive breakpoints
      const handleResize = () => {
        calculateScrollAmount()
      }
      
      window.addEventListener('resize', handleResize)
      return () => window.removeEventListener('resize', handleResize)
    }
  }, [isVisible, calculateScrollAmount])

  const handleProjectClick = useCallback((project: MatchItem) => {
    const swipeItem = buildSwipeItem(project, t)
    setSelectedProject(swipeItem)
  }, [t])

  // Navigation arrow handlers - move exactly one card
  const handlePrevClick = useCallback(() => {
    const newX = Math.min(currentX + cardScrollAmount, 0)
    setCurrentX(newX)
    controls.start({ x: newX, transition: { type: 'spring', stiffness: 300, damping: 30 } })
  }, [currentX, controls, cardScrollAmount])

  const handleNextClick = useCallback(() => {
    const newX = Math.max(currentX - cardScrollAmount, -carouselWidth)
    setCurrentX(newX)
    controls.start({ x: newX, transition: { type: 'spring', stiffness: 300, damping: 30 } })
  }, [currentX, controls, cardScrollAmount, carouselWidth])

  // Track drag position
  const handleDragEnd = (_: unknown, info: { offset: { x: number } }) => {
    setCurrentX(currentX + info.offset.x)
  }

  const canScrollLeft = currentX < 0
  const canScrollRight = currentX > -carouselWidth

  return (
    <section 
      ref={sectionRef}
      id="websites-section"
      className="projects-section"
      aria-labelledby="projects-title"
    >
      <div className="projects-container">
        {/* MY WEBSITES Section - Horizontal Carousel */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="projects-header"
        >
          <h2 id="projects-title" className="projects-title">
            {t('home.projects.websites.title')}
          </h2>
          <p className="projects-subtitle">
            {t('home.projects.websites.subtitle')}
          </p>
        </motion.div>

        <motion.div 
          className="carousel-wrapper"
          style={{ opacity }}
        >
          <motion.div
            ref={carouselRef}
            className="carousel-container"
            whileTap={{ cursor: 'grabbing' }}
          >
              <motion.div
              ref={carouselTrackRef}
              className="carousel-track"
              drag="x"
              dragConstraints={{ right: 0, left: -carouselWidth }}
              dragElastic={0.1}
              dragTransition={{ bounceStiffness: 300, bounceDamping: 30 }}
              animate={controls}
              onDragEnd={handleDragEnd}
            >
              {/* Match projects */}
              {websiteMatchProjects.map((project, index) => (
                <motion.article
                  key={project.id}
                  className="carousel-card"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={isVisible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.5, delay: 0.2 + index * 0.1, ease: 'easeOut' }}
                  whileHover={{ scale: 1.02, y: -8 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleProjectClick(project)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleProjectClick(project)}
                  aria-label={t(`match.items.${project.id}.title`)}
                >
                  <div 
                    className="carousel-card-image"
                    style={{ backgroundImage: `url(${encodeImageUrl(project.imageUrls[0])})` }}
                  >
                    <div className="carousel-card-overlay" />
                  </div>
                  <div className="carousel-card-content">
                    <span className="carousel-card-year">{project.year}</span>
                    <h3 className="carousel-card-title">
                      {t(`match.items.${project.id}.title`)}
                    </h3>
                    <p className="carousel-card-subtitle">
                      {t(`match.items.${project.id}.subtitle`)}
                    </p>
                  </div>
                  <div className="carousel-card-link-indicator">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M7 17L17 7"/>
                      <path d="M7 7h10v10"/>
                    </svg>
                  </div>
                </motion.article>
              ))}
            </motion.div>
              </motion.div>
          
          {/* Navigation Arrows - below carousel */}
          <div className="carousel-nav-container">
            <button 
              className={`carousel-nav-arrow carousel-nav-prev ${!canScrollLeft ? 'carousel-nav-disabled' : ''}`}
              onClick={handlePrevClick}
              disabled={!canScrollLeft}
              aria-label="Previous projects"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6"/>
              </svg>
            </button>
            
            <button 
              className={`carousel-nav-arrow carousel-nav-next ${!canScrollRight ? 'carousel-nav-disabled' : ''}`}
              onClick={handleNextClick}
              disabled={!canScrollRight}
              aria-label="Next projects"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18l6-6-6-6"/>
              </svg>
            </button>
          </div>
          
          {/* Scroll hint - hidden on desktop */}
          <div className="carousel-scroll-hint">
            <span>Drag to explore</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14"/>
              <path d="M12 5l7 7-7 7"/>
            </svg>
          </div>
        </motion.div>

        {/* OTHER PROJECTS Section - Bento Grid */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
          className="projects-header projects-header-other"
        >
          <h2 className="projects-title">
            {t('home.projects.other.title')}
          </h2>
          <p className="projects-subtitle">
            {t('home.projects.other.subtitle')} <strong>{t('home.projects.other.subtitle.https')}</strong>
          </p>
        </motion.div>

        <motion.div 
          className="bento-grid"
          style={{ opacity }}
        >
          {otherProjects.map((project, index) => {
            return (
              <motion.article
                key={project.id}
                className="bento-card"
                initial={{ opacity: 0, y: 20 }}
                animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                transition={{ duration: 0.6, delay: 0.4 + index * 0.1, ease: 'easeOut' }}
                whileHover={{ scale: 1.02, y: -4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleProjectClick(project)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleProjectClick(project)}
                aria-label={t(`match.items.${project.id}.title`)}
              >
                <div 
                  className="bento-card-image"
                  style={{ backgroundImage: `url(${encodeImageUrl(project.imageUrls[0])})` }}
                >
                  <div className="bento-card-overlay" />
                </div>
                <div className="bento-card-content">
                  <div className="bento-card-meta">
                    <span className="bento-card-year">{project.year}</span>
                    <span className="bento-card-type">
                      {project.id === 2 || project.id === 6 ? 'Photography' : 
                       project.id === 9 || project.id === 10 ? 'Video' : 
                       project.id === 7 ? 'AR Concept' : 
                       project.id === 4 ? 'App' : 'Campaign'}
                    </span>
                  </div>
                  <h3 className="bento-card-title">
                    {t(`match.items.${project.id}.title`)}
                  </h3>
                  <p className="bento-card-subtitle">
                    {t(`match.items.${project.id}.subtitle`)}
                  </p>
                </div>
                <div className="bento-card-link-indicator">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 17L17 7"/>
                    <path d="M7 7h10v10"/>
                  </svg>
          </div>
              </motion.article>
            )
          })}
        </motion.div>
      </div>

      <ExpandedProjectView
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  )
})

ProjectsSection.displayName = 'ProjectsSection'

export default ProjectsSection
