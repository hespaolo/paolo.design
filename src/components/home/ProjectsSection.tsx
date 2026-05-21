import { memo, useRef, useState, useEffect, useCallback } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useI18n } from '../../i18n'
import { useExpansion } from '../../contexts/ExpansionContext'
import matchItemsData from '../../data/matchItems.json'
import ExpandedProjectView from '../match/ExpandedProjectView'
import type { SwipeItem } from '../match/SwipeTinder'
import { buildSwipeItem } from '../../utils/buildSwipeItem'
import { trackClick } from '../../utils/analytics'
import './ProjectsSection.css'

interface MatchItem {
  id: number
  year: number
  showInMatch: boolean
  showInHome: boolean
  homeSection: 'websites' | 'other' | null
  category: string | null
  company: string
  companyLink: string
  imageUrls: string[]
}

const matchItems = matchItemsData as MatchItem[]

// Carousel order: 1 nobs tattoo kiosk, 2 nobs 3d thanks, 3 aurora, 4 chess-3d, 5 my contemporary, 6 orologiaio e orafa
const CAROUSEL_ORDER_IDS = [3, 8, 15, 13, 12, 14]

const websiteMatchProjects = matchItems
  .filter(item => item.showInHome && item.homeSection === 'websites')
  .sort((a, b) => CAROUSEL_ORDER_IDS.indexOf(a.id) - CAROUSEL_ORDER_IDS.indexOf(b.id))
const otherProjects = matchItems.filter(item => item.showInHome && item.homeSection === 'other')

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
  const [isVisible, setIsVisible] = useState(false)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)
  const [selectedProject, setSelectedProject] = useState<SwipeItem | null>(null)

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

  useEffect(() => {
    const el = carouselRef.current
    if (!el) return

    const updateScrollState = () => {
      setCanScrollLeft(el.scrollLeft > 0)
      setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 1)
    }

    updateScrollState()
    el.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('resize', updateScrollState)
    return () => {
      el.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [isVisible])

  const handleProjectClick = useCallback((project: MatchItem) => {
    const swipeItem = buildSwipeItem(project, t)
    trackClick('project-card', {
      source: 'projects-carousel',
      project_id: project.id,
      project_name: swipeItem.title,
    })
    setSelectedProject(swipeItem)
  }, [t])

  const getCardScrollAmount = useCallback(() => {
    const el = carouselRef.current
    if (!el) return 360
    const firstCard = el.querySelector('.carousel-card') as HTMLElement
    if (!firstCard) return 360
    const track = el.querySelector('.carousel-track') as HTMLElement
    const gap = track ? parseFloat(window.getComputedStyle(track).gap) || 0 : 0
    return firstCard.getBoundingClientRect().width + gap
  }, [])

  const handlePrevClick = useCallback(() => {
    trackClick('carousel-prev', { source: 'projects-carousel' })
    carouselRef.current?.scrollBy({ left: -getCardScrollAmount(), behavior: 'smooth' })
  }, [getCardScrollAmount])

  const handleNextClick = useCallback(() => {
    trackClick('carousel-next', { source: 'projects-carousel' })
    carouselRef.current?.scrollBy({ left: getCardScrollAmount(), behavior: 'smooth' })
  }, [getCardScrollAmount])

  return (
    <section 
      ref={sectionRef}
      id="websites-section"
      className="projects-section section-base"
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
          <h2 id="projects-title" className="projects-title section-title">
            {t('home.projects.websites.title')}
          </h2>
          <p className="projects-subtitle section-subtitle">
            {t('home.projects.websites.subtitle')}
          </p>
        </motion.div>

        <motion.div 
          className="carousel-wrapper"
          style={{ opacity }}
        >
          <div
            ref={carouselRef}
            className="carousel-container"
          >
            <div className="carousel-track">
              {websiteMatchProjects.map((project, index) => (
                <motion.article
                  key={project.id}
                  className="carousel-card"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={isVisible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.5, delay: 0.2 + index * 0.1, ease: 'easeOut' }}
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
            </div>
          </div>
          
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
            <span>Scroll to explore</span>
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
          <h2 className="projects-title section-title">
            {t('home.projects.other.title')}
          </h2>
          <p className="projects-subtitle section-subtitle">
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
                      {project.category || 'Project'}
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
