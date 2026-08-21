import { memo, useRef, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { gsap } from '../../utils/gsapScroll'
import { useI18n } from '../../i18n'
import matchItemsData from '../../data/matchItems.json'
import { trackClick } from '../../utils/analytics'
import Eyebrow from '../ui/Eyebrow'
import Chip from '../ui/Chip'
import ProjectStoryCard, { type StoryOrigin } from './ProjectStoryCard'
import { useExpansion } from '../../contexts/ExpansionContext'
import type { MatchItemData } from '../../utils/buildSwipeItem'
import './ProjectsSection.css'

type MatchItem = MatchItemData

const matchItems = matchItemsData as MatchItem[]

// Carousel order: 1 corners (paid client work, CMS), 2 nana, 3 nobs (umbrella
// case study), 4 paolo.design, 5 aurora, 6 chess-3d, 7 my contemporary,
// 8 orologiaio e orafa.
// Listed explicitly on purpose: an id missing from here gets indexOf === -1 and
// silently sorts to the front.
const CAROUSEL_ORDER_IDS = [17, 18, 3, 16, 15, 13, 12, 14]

const websiteMatchProjects = matchItems
  .filter(item => item.showInHome && item.homeSection === 'websites')
  .sort((a, b) => CAROUSEL_ORDER_IDS.indexOf(a.id) - CAROUSEL_ORDER_IDS.indexOf(b.id))
const otherProjects = matchItems.filter(item => item.showInHome && item.homeSection === 'other')

type ProjectView = 'websites' | 'other'
const VIEWS: ProjectView[] = ['websites', 'other']
const VIEW_COUNTS: Record<ProjectView, number> = {
  websites: websiteMatchProjects.length,
  other: otherProjects.length,
}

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
  const reduce = useReducedMotion()
  const sectionRef = useRef<HTMLDivElement>(null)
  const viewsRef = useRef<HTMLDivElement>(null)
  const tablistRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  // Hover-capable (desktop) devices open a panel on hover/focus and navigate on click.
  // Touch devices have no hover, so we keep nothing pre-opened and require a tap to expand.
  const [hoverCapable] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches,
  )
  const [openPanel, setOpenPanel] = useState(hoverCapable ? 0 : -1)
  const [view, setView] = useState<ProjectView>('websites')
  // Touch only: the tapped project blown up to a fullscreen story card, plus the
  // rect it was tapped from so the card can grow out of it.
  const [story, setStory] = useState<{ project: MatchItem; origin: StoryOrigin } | null>(null)
  const { setIsExpanded } = useExpansion()

  // Scroll-scrubbed parallax fade (GSAP): in at the section's entry, full
  // through the middle, out toward the exit. Geometry mirrors the previous
  // framer offset ['start end', 'end start']. Skipped under reduced motion.
  useEffect(() => {
    const section = sectionRef.current
    const views = viewsRef.current
    if (!section || !views || reduce) return
    const ctx = gsap.context(() => {
      gsap.to(views, {
        keyframes: {
          '0%': { opacity: 0 },
          '15%': { opacity: 1 },
          '85%': { opacity: 1 },
          '100%': { opacity: 0 },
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
  }, [reduce])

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

  useEffect(() => {
    setIsExpanded(story !== null)
    // Navigating out of the section while a story is open must not leave the
    // navbar permanently hidden.
    return () => setIsExpanded(false)
  }, [story, setIsExpanded])

  const handleViewChange = useCallback(
    (next: ProjectView) => {
      setView(next)
      setOpenPanel(hoverCapable ? 0 : -1)
      trackClick('projects-view-toggle', { source: 'projects-section', view: next })
    },
    [hoverCapable],
  )

  // Roving arrow keys on the segmented control (tablist pattern).
  const handleTablistKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      const current = VIEWS.indexOf(view)
      const next =
        VIEWS[(current + (e.key === 'ArrowRight' ? 1 : -1) + VIEWS.length) % VIEWS.length]
      handleViewChange(next)
      tablistRef.current?.querySelector<HTMLButtonElement>(`[data-view="${next}"]`)?.focus()
    },
    [view, handleViewChange],
  )

  const handleProjectClick = useCallback(
    (project: MatchItem, source: string) => {
      trackClick('project-card', {
        source,
        project_id: project.id,
        project_name: t(`match.items.${project.id}.title`),
      })
      navigate(`/${lang}/project/${project.id}`)
    },
    [t, lang, navigate],
  )

  const openStory = useCallback(
    (project: MatchItem, element: HTMLElement, source: string) => {
      const rect = element.getBoundingClientRect()
      trackClick('project-story-open', {
        source,
        project_id: project.id,
        project_name: t(`match.items.${project.id}.title`),
      })
      setStory({
        project,
        origin: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      })
    },
    [t],
  )

  const closeStory = useCallback(() => setStory(null), [])

  const openStoryProject = useCallback(
    (project: { id: number }) => {
      const full = matchItems.find(item => item.id === project.id)
      if (!full) return
      setStory(null)
      handleProjectClick(full, 'project-story')
    },
    [handleProjectClick],
  )

  // With a pointer, a click goes straight to the case study: the panel is
  // already open under the cursor and shows the cover, the title and the year,
  // so a fullscreen overview in between is a screen that says what you just
  // looked at. On touch there is no hover, nothing is pre-opened, and the
  // overview is what gives the tap somewhere to land.
  const handlePanelActivate = useCallback(
    (project: MatchItem, index: number, element: HTMLElement) => {
      setOpenPanel(index)
      if (hoverCapable) {
        handleProjectClick(project, 'projects-panels')
        return
      }
      openStory(project, element, 'projects-panels')
    },
    [openStory, hoverCapable, handleProjectClick],
  )

  const handleBentoActivate = useCallback(
    (project: MatchItem, element: HTMLElement) => {
      if (hoverCapable) {
        handleProjectClick(project, 'projects-bento')
        return
      }
      openStory(project, element, 'projects-bento')
    },
    [openStory, hoverCapable, handleProjectClick],
  )

  const viewTransition = reduce
    ? { duration: 0 }
    : { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const }

  return (
    <section
      ref={sectionRef}
      id="websites-section"
      className="projects-section section-base"
      aria-labelledby="projects-title"
    >
      <div className="projects-container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="projects-header"
        >
          <h2 id="projects-title" className="projects-title section-title">
            {t('home.projects.title')}
          </h2>
          <p className="projects-subtitle section-subtitle">
            {view === 'websites' ? (
              t('home.projects.subtitle.websites')
            ) : (
              <>
                {t('home.projects.subtitle.other')}{' '}
                <strong>{t('home.projects.subtitle.other.https')}</strong>
              </>
            )}
          </p>

          {/* Segmented control */}
          <div
            ref={tablistRef}
            className="seg-control"
            role="tablist"
            aria-label={t('home.projects.title')}
            onKeyDown={handleTablistKeyDown}
          >
            {VIEWS.map(v => (
              <button
                key={v}
                type="button"
                role="tab"
                data-view={v}
                id={`projects-tab-${v}`}
                aria-selected={view === v}
                aria-controls={`projects-view-${v}`}
                tabIndex={view === v ? 0 : -1}
                className={`seg-option${view === v ? ' is-active' : ''}`}
                onClick={() => handleViewChange(v)}
              >
                {view === v && (
                  <motion.span
                    layoutId="projects-seg-thumb"
                    className="seg-thumb"
                    transition={
                      reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }
                    }
                  />
                )}
                <span className="seg-label">{t(`home.projects.view.${v}`)}</span>
                <span className="seg-count">{VIEW_COUNTS[v]}</span>
              </button>
            ))}
          </div>
        </motion.div>

        <div className="projects-views" ref={viewsRef}>
          <AnimatePresence mode="wait" initial={false}>
            {view === 'websites' ? (
              <motion.div
                key="websites"
                id="projects-view-websites"
                role="tabpanel"
                aria-labelledby="projects-tab-websites"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={viewTransition}
              >
                <div className="ws-panels">
                  {websiteMatchProjects.map((project, index) => (
                    <div
                      key={project.id}
                      className={`ws-panel ${index === openPanel ? 'open' : ''}`}
                      onMouseEnter={hoverCapable ? () => setOpenPanel(index) : undefined}
                      onFocus={hoverCapable ? () => setOpenPanel(index) : undefined}
                      onClick={e => handlePanelActivate(project, index, e.currentTarget)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e =>
                        e.key === 'Enter' && handlePanelActivate(project, index, e.currentTarget)
                      }
                      aria-label={t(`match.items.${project.id}.title`)}
                    >
                      <div
                        className="ws-panel-image"
                        style={{ backgroundImage: `url(${encodeImageUrl(project.imageUrls[0])})` }}
                      />
                      <div className="ws-panel-overlay" />
                      <span className="ws-panel-spine">{t(`match.items.${project.id}.title`)}</span>
                      <div className="ws-panel-reveal">
                        <span className="ws-panel-year">{project.year}</span>
                        <span className="ws-panel-year ws-panel-context">
                          {t(`project.context.${project.context}`)}
                        </span>
                        <h3 className="ws-panel-title">{t(`match.items.${project.id}.title`)}</h3>
                        <p className="ws-panel-subtitle">
                          {t(`match.items.${project.id}.subtitle`)}
                        </p>
                      </div>
                      <div className="ws-panel-indicator">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M7 17L17 7" />
                          <path d="M7 7h10v10" />
                        </svg>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="other"
                id="projects-view-other"
                role="tabpanel"
                aria-labelledby="projects-tab-other"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={viewTransition}
              >
                <div className="bento-grid">
                  {otherProjects.map((project, index) => (
                    <motion.article
                      key={project.id}
                      className="bento-card"
                      initial={reduce ? false : { opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.5,
                        delay: reduce ? 0 : index * 0.06,
                        ease: 'easeOut',
                      }}
                      onClick={e => handleBentoActivate(project, e.currentTarget)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e =>
                        e.key === 'Enter' && handleBentoActivate(project, e.currentTarget)
                      }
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
                          <Chip variant="tag" className="bento-card-context">
                            {t(`project.context.${project.context}`)}
                          </Chip>
                        </div>
                        <h3 className="bento-card-title">{t(`match.items.${project.id}.title`)}</h3>
                        <p className="bento-card-subtitle">
                          {t(`match.items.${project.id}.subtitle`)}
                        </p>
                      </div>
                      <div className="bento-card-link-indicator">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M7 17L17 7" />
                          <path d="M7 7h10v10" />
                        </svg>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <ProjectStoryCard
        project={story?.project ?? null}
        origin={story?.origin ?? null}
        onClose={closeStory}
        onOpenProject={openStoryProject}
      />
    </section>
  )
})

ProjectsSection.displayName = 'ProjectsSection'

export default ProjectsSection
