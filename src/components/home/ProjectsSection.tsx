import { memo, useRef, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useI18n } from '../../i18n'
import matchItemsData from '../../data/matchItems.json'
import { trackClick } from '../../utils/analytics'
import Eyebrow from '../ui/Eyebrow'
import Chip from '../ui/Chip'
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
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const sectionRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [openPanel, setOpenPanel] = useState(0)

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

  const handleProjectClick = useCallback((project: MatchItem) => {
    trackClick('project-card', {
      source: 'projects-panels',
      project_id: project.id,
      project_name: t(`match.items.${project.id}.title`),
    })
    navigate(`/${lang}/project/${project.id}`)
  }, [t, lang, navigate])

  // Desktop: hover already opened the panel, so a click opens the project modal.
  // Touch: first tap expands the panel, a tap on the already-open panel opens the modal.
  const handlePanelActivate = useCallback((project: MatchItem, index: number) => {
    const hoverCapable = typeof window !== 'undefined'
      && window.matchMedia('(hover: hover)').matches
    if (hoverCapable || index === openPanel) {
      handleProjectClick(project)
    } else {
      setOpenPanel(index)
    }
  }, [handleProjectClick, openPanel])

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
          className="ws-panels"
          style={{ opacity }}
        >
          {websiteMatchProjects.map((project, index) => (
            <article
              key={project.id}
              className={`ws-panel ${index === openPanel ? 'open' : ''}`}
              onMouseEnter={() => setOpenPanel(index)}
              onFocus={() => setOpenPanel(index)}
              onClick={() => handlePanelActivate(project, index)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleProjectClick(project)}
              aria-label={t(`match.items.${project.id}.title`)}
            >
              <div
                className="ws-panel-image"
                style={{ backgroundImage: `url(${encodeImageUrl(project.imageUrls[0])})` }}
              />
              <div className="ws-panel-overlay" />
              <span className="ws-panel-spine">
                {t(`match.items.${project.id}.title`)}
              </span>
              <div className="ws-panel-reveal">
                <span className="ws-panel-year">{project.year}</span>
                <h3 className="ws-panel-title">
                  {t(`match.items.${project.id}.title`)}
                </h3>
                <p className="ws-panel-subtitle">
                  {t(`match.items.${project.id}.subtitle`)}
                </p>
              </div>
              <div className="ws-panel-indicator">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17L17 7"/>
                  <path d="M7 7h10v10"/>
                </svg>
              </div>
            </article>
          ))}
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
                    <Eyebrow as="span" variant="tag" className="bento-card-year">
                      {project.year}
                    </Eyebrow>
                    <Chip variant="tag" className="bento-card-type">
                      {project.category || 'Project'}
                    </Chip>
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
    </section>
  )
})

ProjectsSection.displayName = 'ProjectsSection'

export default ProjectsSection
