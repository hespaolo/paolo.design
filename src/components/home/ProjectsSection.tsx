import { memo, useRef, useState, useEffect, useCallback } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import type { Variants } from 'framer-motion'
import { gsap, ScrollTrigger } from '../../utils/gsapScroll'
import { useI18n } from '../../i18n'
import matchItemsData from '../../data/matchItems.json'
import { trackClick } from '../../utils/analytics'
import Eyebrow from '../ui/Eyebrow'
import Chip from '../ui/Chip'
import SegmentedControl from '../ui/SegmentedControl'
import BentoCover from './BentoCover'
import { getResponsiveImageProps } from '../../utils/imageVariants'
import { ExternalArrowIcon } from '../ui/icons'
import Button from '../common/Button'
import { cardImageUrls, type MatchItemData } from '../../utils/buildSwipeItem'
import './ProjectsSection.css'

type MatchItem = MatchItemData

const matchItems = matchItemsData as MatchItem[]

// Carousel order: 1 corners (paid client work, CMS), 2 smartgreen (brand book
// and site for a real team), 3 aurora, 4 nobs (umbrella case study),
// 5 chess-3d, 6 nana, 7 senza frizioni, 8 paolo.design, 9 my contemporary,
// 10 orologiaio e orafa.
// Listed explicitly on purpose: an id missing from here gets indexOf === -1 and
// silently sorts to the front.
const CAROUSEL_ORDER_IDS = [17, 20, 15, 3, 13, 18, 21, 16, 12, 14]

// Mobile shows the first few as a swipeable row and keeps the rest behind a
// "show more" grid: nine stacked tiles were two and a half screens of scrolling.
const MOBILE_HIGHLIGHTS = 5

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

/* Both panels stay mounted; the one off screen carries `hidden`.

   They used to be swapped through AnimatePresence, so the second tab only
   existed after a click, and the prerendered home linked to eight of the
   sixteen case studies. The other eight had no <a href> anywhere on the site.
   Now the swap is two steps of state: `view` is the tab the user picked, `shown`
   is the panel on screen. The old panel plays `out`, and when that finishes
   `shown` catches up and the new one plays `in` from its parked `idle` pose:
   the same exit-then-enter AnimatePresence mode="wait" gave, with both panels
   in the DOM the whole time. */
const PANEL_VARIANTS: Variants = {
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -16 },
  idle: { opacity: 0, y: 24, transition: { duration: 0 } },
}

/* The bento cards inherit the panel's label, so their staggered entrance still
   plays every time the tab opens rather than once, invisibly, at mount. */
const BENTO_CARD_VARIANTS: Variants = {
  in: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: index * 0.06, ease: 'easeOut' },
  }),
  idle: { opacity: 0, y: 20, transition: { duration: 0 } },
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
  const [isVisible, setIsVisible] = useState(false)
  // Hover-capable (desktop) devices open a panel on hover/focus. Touch devices
  // have no hover, so nothing is pre-opened and a tap opens the panel it lands on.
  const [hoverCapable] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches,
  )
  const [openPanel, setOpenPanel] = useState(hoverCapable ? 0 : -1)
  const [showMore, setShowMore] = useState(false)
  const [view, setView] = useState<ProjectView>('websites')
  const [shown, setShown] = useState<ProjectView>('websites')
  // Shared counter driving every bento cover's cross-fade.
  const [tick, setTick] = useState(0)
  const [docVisible, setDocVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden,
  )

  // Opening the mobile grid, or swapping to the bento, changes the section's
  // height: the fade below measured the old one, so without a refresh the new
  // cards sit in its fade-out and read washed out while still mid-screen.
  const heightChanged = useRef(false)
  useEffect(() => {
    if (!heightChanged.current) {
      heightChanged.current = true
      return
    }
    ScrollTrigger.refresh()
  }, [showMore, shown])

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

    const section = sectionRef.current
    if (section) observer.observe(section)

    return () => observer.disconnect()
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

  // The segmented control hands back the option id; keyboard and focus live in it.
  const handleViewChange = useCallback(
    (id: string) => {
      const next = id as ProjectView
      setView(next)
      // No exit to wait for under reduced motion: the panels swap at once.
      if (reduce) setShown(next)
      setOpenPanel(hoverCapable ? 0 : -1)
      trackClick('projects-view-toggle', { source: 'projects-section', view: next })
    },
    [hoverCapable, reduce],
  )

  const panelState = (id: ProjectView) => (shown !== id ? 'idle' : view === id ? 'in' : 'out')
  const handlePanelAnimationComplete = (id: ProjectView) => (definition: unknown) => {
    if (definition === 'out' && view !== id) setShown(view)
  }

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

          {/* Tabs: projects-tab-<view> controls projects-view-<view> below. */}
          <SegmentedControl
            className="projects-seg"
            idPrefix="projects"
            surface="light"
            aria-label={t('home.projects.title')}
            items={VIEWS.map(v => ({
              id: v,
              label: t(`home.projects.view.${v}`),
              count: VIEW_COUNTS[v],
            }))}
            value={view}
            onChange={handleViewChange}
          />
        </motion.div>

        <div className="projects-views" ref={viewsRef}>
          <motion.div
            id="projects-view-websites"
            role="tabpanel"
            aria-labelledby="projects-tab-websites"
            hidden={shown !== 'websites'}
            variants={PANEL_VARIANTS}
            initial={false}
            animate={panelState('websites')}
            transition={viewTransition}
            onAnimationComplete={handlePanelAnimationComplete('websites')}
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
                    {...getResponsiveImageProps(project.thumb ?? project.imageUrls[0], {
                      sizes: '(max-width: 767px) 100vw, 720px',
                    })}
                    style={
                      !project.thumb && project.coverPosition
                        ? { objectPosition: project.coverPosition }
                        : undefined
                    }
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
                    <p className="ws-panel-subtitle">{t(`match.items.${project.id}.subtitle`)}</p>
                  </div>
                  <div className="ws-panel-indicator">
                    <ExternalArrowIcon />
                  </div>
                </Link>
              ))}
            </div>

            {/* Mobile only (hidden from 1024px up, where the accordion shows all
                nine): the projects past the highlights, as a small grid. */}
            {websiteMatchProjects.length > MOBILE_HIGHLIGHTS && (
              <div className="ws-more">
                {showMore && (
                  <div className="ws-more-grid" id="ws-more-grid">
                    {websiteMatchProjects.slice(MOBILE_HIGHLIGHTS).map(project => (
                      <Link
                        key={project.id}
                        to={`/${lang}/project/${project.id}`}
                        className="ws-more-card"
                        onClick={() => trackProjectClick(project, 'projects-more')}
                      >
                        <img
                          className="ws-more-image"
                          {...getResponsiveImageProps(project.thumb ?? project.imageUrls[0], {
                            sizes: '50vw',
                          })}
                          style={
                            !project.thumb && project.coverPosition
                              ? { objectPosition: project.coverPosition }
                              : undefined
                          }
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                        />
                        <span className="ws-more-overlay" aria-hidden="true" />
                        <span className="ws-more-title">
                          {t(`match.items.${project.id}.title`)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
                <Button
                  variant="outline-light"
                  size="sm"
                  className="ws-more-toggle"
                  aria-expanded={showMore}
                  aria-controls="ws-more-grid"
                  trackingLabel={showMore ? 'projects-show-less' : 'projects-show-more'}
                  onClick={() => setShowMore(v => !v)}
                >
                  {showMore
                    ? t('home.projects.showLess')
                    : t('home.projects.showMore').replace(
                        '{n}',
                        String(websiteMatchProjects.length - MOBILE_HIGHLIGHTS),
                      )}
                </Button>
              </div>
            )}
          </motion.div>

          <motion.div
            id="projects-view-other"
            role="tabpanel"
            aria-labelledby="projects-tab-other"
            hidden={shown !== 'other'}
            variants={PANEL_VARIANTS}
            initial={false}
            animate={panelState('other')}
            transition={viewTransition}
            onAnimationComplete={handlePanelAnimationComplete('other')}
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
                  variants={reduce ? undefined : BENTO_CARD_VARIANTS}
                  custom={index}
                  onClick={() => trackProjectClick(project, 'projects-bento')}
                >
                  <BentoCover
                    images={cardImageUrls(project)}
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
                    <p className="bento-card-subtitle">{t(`match.items.${project.id}.subtitle`)}</p>
                  </div>
                  <div className="bento-card-link-indicator">
                    <ExternalArrowIcon />
                  </div>
                </MotionLink>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
})

ProjectsSection.displayName = 'ProjectsSection'

export default ProjectsSection
