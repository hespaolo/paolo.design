import { memo, useRef, useState, useEffect, useCallback } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { gsap } from '../../utils/gsapScroll'
import { useI18n } from '../../i18n'
import matchItemsData from '../../data/matchItems.json'
import { trackClick } from '../../utils/analytics'
import Eyebrow from '../ui/Eyebrow'
import Chip from '../ui/Chip'
import BentoCover from './BentoCover'
import { getResponsiveImageProps } from '../../utils/imageVariants'
import { ExternalArrowIcon } from '../ui/icons'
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

/* Bento cross-fade timing.

   One interval for the whole grid (see the tick effect below), one CSS
   transition per card. Six cards of stagger at 700ms each, plus the fade
   itself, is 5.4s — so every card has settled before the next tick at 6s.
   Push the stagger higher and the last card would still be fading when the
   next cycle starts. */
const BENTO_CYCLE_MS = 6000
const BENTO_FADE_MS = 1200
const BENTO_STAGGER_MS = 700

// Cards are real anchors now, so framer wraps the router Link rather than a
// plain <a>: client-side navigation stays, and the href ships in the HTML.
const MotionLink = motion(Link)

const ProjectsSection = memo(() => {
  const { t, lang } = useI18n()
  const reduce = useReducedMotion()
  const sectionRef = useRef<HTMLDivElement>(null)
  const viewsRef = useRef<HTMLDivElement>(null)
  const tablistRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  // Hover-capable (desktop) devices open a panel on hover/focus. Touch devices
  // have no hover, so nothing is pre-opened and a tap opens the panel it lands on.
  const [hoverCapable] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches,
  )
  const [openPanel, setOpenPanel] = useState(hoverCapable ? 0 : -1)
  const [view, setView] = useState<ProjectView>('websites')
  // Shared counter driving every bento cover's cross-fade.
  const [tick, setTick] = useState(0)
  const [docVisible, setDocVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden,
  )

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
    const onVisibility = () => setDocVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  /* One timer for the whole grid: seven independent ones would wake the main
     thread seven times as often for the same result. It runs only while the
     bento is the visible view, the section is on screen and the tab is in the
     foreground — and never under reduced motion, where the first photo stays. */
  useEffect(() => {
    if (reduce || view !== 'other' || !isVisible || !docVisible) return
    const id = window.setInterval(() => setTick(v => v + 1), BENTO_CYCLE_MS)
    return () => window.clearInterval(id)
  }, [reduce, view, isVisible, docVisible])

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

  // Navigation is the Link's job now — this only reports the click.
  const trackProjectClick = useCallback(
    (project: MatchItem, source: string) => {
      trackClick('project-card', {
        source,
        project_id: project.id,
        project_name: t(`match.items.${project.id}.title`),
      })
    },
    [t],
  )

  /* No intermediate fullscreen overview any more, on any input.

     It used to exist for touch only: with no hover nothing was pre-opened, so
     the overview was what a tap had to land on. It was a screen that repeated
     the cover, the title and the year you had just tapped, then asked for a
     second tap to reach the actual case study. Now every card is a link
     straight to /:lang/project/:id — which also means a crawler can finally
     follow the home page into the eighteen project pages. */
  const handlePanelClick = useCallback(
    (project: MatchItem, index: number) => {
      setOpenPanel(index)
      trackProjectClick(project, 'projects-panels')
    },
    [trackProjectClick],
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
                    <Link
                      key={project.id}
                      to={`/${lang}/project/${project.id}`}
                      className={`ws-panel ${index === openPanel ? 'open' : ''}`}
                      /* Explicit, not derived from the content: the spine that
                         shows the title on a closed panel is aria-hidden (it
                         would say the name twice on an open one), and the block
                         that holds the real title sits at opacity 0 until the
                         panel opens — which axe, correctly, reads as a link
                         with no accessible text. */
                      aria-label={t(`match.items.${project.id}.title`)}
                      onMouseEnter={hoverCapable ? () => setOpenPanel(index) : undefined}
                      onFocus={hoverCapable ? () => setOpenPanel(index) : undefined}
                      onClick={() => handlePanelClick(project, index)}
                    >
                      {/* A real <img>, not a CSS background: a background can
                          neither be lazy-loaded nor carry a srcset, so all eight
                          covers were fetched at full size the moment the home
                          page loaded — around 1MB of screenshots for a strip
                          that sits well below the fold. */}
                      <img
                        className="ws-panel-image"
                        {...getResponsiveImageProps(project.imageUrls[0], {
                          sizes: '(max-width: 767px) 100vw, 720px',
                        })}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                      />
                      <div className="ws-panel-overlay" />
                      {/* The spine repeats the title for the collapsed state, so
                          it is hidden from assistive tech: the link would
                          otherwise announce the project name twice. */}
                      <span className="ws-panel-spine" aria-hidden="true">
                        {t(`match.items.${project.id}.title`)}
                      </span>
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
                        <ExternalArrowIcon />
                      </div>
                    </Link>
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
                <div
                  className="bento-grid"
                  style={{ '--bento-cover-fade': `${BENTO_FADE_MS}ms` } as CSSProperties}
                >
                  {otherProjects.map((project, index) => (
                    <MotionLink
                      key={project.id}
                      to={`/${lang}/project/${project.id}`}
                      className="bento-card"
                      initial={reduce ? false : { opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.5,
                        delay: reduce ? 0 : index * 0.06,
                        ease: 'easeOut',
                      }}
                      onClick={() => trackProjectClick(project, 'projects-bento')}
                    >
                      <BentoCover
                        images={project.imageUrls}
                        tick={tick}
                        cardIndex={index}
                        staggerMs={BENTO_STAGGER_MS}
                      />
                      <div className="bento-card-overlay" />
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
                        <ExternalArrowIcon />
                      </div>
                    </MotionLink>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
})

ProjectsSection.displayName = 'ProjectsSection'

export default ProjectsSection
