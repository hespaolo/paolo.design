import { memo, useEffect, useLayoutEffect, useState, useRef, useCallback } from 'react'
import {
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from 'framer-motion'
import type { ExpandOrigin, SwipeItem } from './types'
import { project as projectMomentum, spring } from '../../utils/springs'
import { useI18n } from '../../i18n'
import FloatingActionBar from '../common/FloatingActionBar'
import type { FloatingAction } from '../common/FloatingActionBar'
import { ExternalArrowIcon, MailIcon } from '../ui/icons'
import { getMailtoUrl } from '../../config/contact'
import { trackClick } from '../../utils/analytics'
import { getResponsiveImageProps } from '../../utils/imageVariants'
import { renderRichText } from '../../utils/renderRichText'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import SiteChoicePopover from '../project/SiteChoicePopover'
import { getProjectSiteLinks } from '../../config/projectSiteLinks'
import './ExpandedProjectView.css'

const DESKTOP_BREAKPOINT = 1024

// Apple's drawer numbers: response around 0.3 with a little bounce, because a
// sheet is something you pull. The desktop panel is not pulled, so no bounce.
const SHEET_SPRING = spring(0.35, 0.85)
const PANEL_SPRING = spring(0.3, 1)
const BACKDROP_FADE = { duration: 0.25 }

type ProjectDetails = NonNullable<SwipeItem['projectDetails']>

// Static icons, built once: the same element can be rendered in both branches.
const CLOSE_ICON = (
  <svg
    aria-hidden="true"
    focusable="false"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={2}
    stroke="currentColor"
    width={24}
    height={24}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
)

const CHECK_ICON = (
  <svg
    className="expanded-list__icon expanded-list__icon--check"
    fill="currentColor"
    viewBox="0 0 20 20"
  >
    <path
      fillRule="evenodd"
      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
      clipRule="evenodd"
    />
  </svg>
)

const HEART_ICON = (
  <svg
    className="expanded-list__icon expanded-list__icon--heart"
    fill="currentColor"
    viewBox="0 0 20 20"
  >
    <path
      fillRule="evenodd"
      d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"
      clipRule="evenodd"
    />
  </svg>
)

/** Icon + text rows (achievements, hobbies): same list, different icon. */
const IconList = ({ items, icon }: { items: string[]; icon: React.ReactNode }) => (
  <ul className="expanded-list">
    {items.map((item, index) => (
      <li key={index} className="expanded-list__item">
        {icon}
        <span className="expanded-list__text">{item}</span>
      </li>
    ))}
  </ul>
)

/**
 * The content column: description, role, steps, technologies, achievements,
 * hobbies. Rendered once in the desktop panel and once in the mobile sheet,
 * so it lives here rather than in the two branches.
 */
const ProjectDetailsContent = ({ details }: { details: ProjectDetails }) => {
  const { t } = useI18n()
  return (
    <div className="expanded-details">
      {details.description && (
        <p className="expanded-details__text expanded-details__text--lead">
          {renderRichText(details.description)}
        </p>
      )}
      {details.role && <p className="expanded-details__text">{renderRichText(details.role)}</p>}
      {details.steps && details.steps.length > 0 && (
        <div>
          <h3 className="expanded-details__heading expanded-details__heading--steps">
            {t('match.expanded.section.steps')}
          </h3>
          <ol className="expanded-steps">
            {details.steps.map((step, index) => (
              <li key={index} className="expanded-steps__item">
                <span aria-hidden className="expanded-steps__index">
                  {index + 1}
                </span>
                <div>
                  <h4 className="expanded-steps__title">{step.title}</h4>
                  <p className="expanded-steps__text">{renderRichText(step.content)}</p>
                  {step.link && (
                    <a
                      href={step.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="expanded-steps__link"
                    >
                      {step.linkLabel ?? step.link} ↗
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
      {details.technologies && details.technologies.length > 0 && (
        <div className="expanded-tech">
          {details.technologies.map((tech, index) => (
            <span key={index} className="expanded-tech__chip">
              {tech}
            </span>
          ))}
        </div>
      )}
      {details.achievements && details.achievements.length > 0 && (
        <IconList items={details.achievements} icon={CHECK_ICON} />
      )}
      {details.hobbies && details.hobbies.length > 0 && (
        <div>
          <h3 className="expanded-details__heading">{t('match.expanded.section.hobbies')}</h3>
          <IconList items={details.hobbies} icon={HEART_ICON} />
        </div>
      )}
    </div>
  )
}

interface ExpandedProjectViewProps {
  project: SwipeItem
  /** Where the opening control was pressed; the panel grows out of it. */
  origin?: ExpandOrigin | null
  onClose: () => void
}

const ExpandedProjectView = memo(({ project, origin, onClose }: ExpandedProjectViewProps) => {
  const { t } = useI18n()
  // Resolved synchronously: this view only ever mounts client-side, after a
  // tap. Starting at `false` and flipping in an effect rendered the mobile
  // sheet for one frame on desktop; and because the sheet is a drag surface,
  // its presence registration outlived that frame (framer's usePresence
  // never unregisters on unmount) and the exit animation could never
  // complete, so the closed panel stayed mounted, invisible, on top of the deck.
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`).matches,
  )
  const reduceMotion = useReducedMotion()

  // NOBS shipped three live things, so its one "visit" link opens a chooser
  // instead of picking one of them for you.
  const siteLinks = getProjectSiteLinks(project?.id)
  const [siteChoiceOpen, setSiteChoiceOpen] = useState(false)
  const siteChoiceOrigin = useRef<{ x: number; y: number } | null>(null)
  const openSiteChoice = useCallback((event: React.MouseEvent) => {
    event.preventDefault()
    siteChoiceOrigin.current = { x: event.clientX, y: event.clientY }
    setSiteChoiceOpen(open => !open)
  }, [])

  const modalRef = useRef<HTMLDivElement>(null)

  const handleClose = useCallback(() => {
    trackClick('expanded-project-close', {
      source: 'expanded-project',
      project_id: project?.id ?? '',
      project_name: project?.title ?? '',
    })
    onClose()
  }, [onClose, project])

  const handleCompanyLinkClick = useCallback(() => {
    trackClick('expanded-project-company-link', {
      source: 'expanded-project',
      project_id: project?.id ?? '',
      project_name: project?.title ?? '',
      destination: project?.companyLink ?? '',
    })
  }, [project])

  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`)
    const handler = () => setIsDesktop(mql.matches)
    handler()
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [])

  // The view now mounts only while a project is open (the page wraps it in
  // AnimatePresence), so the lock lives for exactly its lifetime.
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    },
    [onClose],
  )

  useEffect(() => {
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [handleEscape])

  // Trap focus inside the dialog (desktop panel and mobile sheet alike) and
  // restore it to the trigger on close.
  useFocusTrap(modalRef, true)

  // Desktop panel: scale from the control that opened it, not from the centre
  // of the screen, so the spatial link between button and content is visible.
  // Set before first paint; a transform-origin applied after the first frame
  // would make the panel visibly jump.
  useLayoutEffect(() => {
    const el = modalRef.current
    if (!el || !isDesktop) return
    if (!origin) {
      el.style.transformOrigin = ''
      return
    }
    const rect = el.getBoundingClientRect()
    el.style.transformOrigin = `${origin.x - rect.left}px ${origin.y - rect.top}px`
  }, [isDesktop, origin])

  // Mobile sheet: dragged 1:1 from its hero, dismissed where a flick would
  // land, sprung back with the finger's velocity otherwise.
  const sheetY = useMotionValue(0)
  const dragControls = useDragControls()
  const [offscreenY] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 1000))
  // The scrim thins as the sheet is pulled down, so the page underneath comes
  // back gradually and the gesture reads as reversible the whole way.
  const sheetBackdropOpacity = useTransform(sheetY, [0, offscreenY], [1, 0])
  const dismissing = useRef(false)

  const startSheetDrag = useCallback(
    (event: React.PointerEvent) => {
      if (reduceMotion) return
      dragControls.start(event)
    },
    [dragControls, reduceMotion],
  )

  const onSheetDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const height = modalRef.current?.offsetHeight ?? offscreenY
      const projected = sheetY.get() + projectMomentum(info.velocity.y)
      if (projected > height * 0.4 && !dismissing.current) {
        dismissing.current = true
        // Leave along the path it came in on, at the speed the hand let go.
        animate(sheetY, height, {
          ...spring(0.35, 1, { velocity: info.velocity.y }),
          onComplete: onClose,
        })
      } else {
        animate(sheetY, 0, spring(0.35, 0.8, { velocity: info.velocity.y }))
      }
    },
    [offscreenY, onClose, sheetY],
  )

  const images = project.imageUrls || (project.imageUrl ? [project.imageUrl] : [])

  // The two close buttons share one recipe (.expanded-close); the modifier
  // keeps what differs, which is only where each one is pinned.
  const renderCloseButton = (modifier: string) => (
    <button
      type="button"
      onClick={handleClose}
      className={`expanded-close ${modifier}`}
      aria-label={t('aria.close')}
    >
      {CLOSE_ICON}
    </button>
  )

  const companyLine = project.company && !project.companyLink && (
    <div className="expanded-hero-company">{project.company}</div>
  )

  /* Same bar as a case study page: the live site (a chooser when the project
     shipped more than one) and the mail. It used to be a glass pill inside the
     hero, which put the one action that leaves the site in the one place a
     thumb never goes. Rendered inside the dialog so the focus trap reaches it,
     and because the panel and the sheet both carry a transform: a fixed child
     resolves against them, so the bar sits on the panel's bottom edge and
     rides the sheet as it is dragged. */
  const actionBarItems: FloatingAction[] = []
  if (project.companyLink) {
    actionBarItems.push(
      siteLinks
        ? {
            id: 'open-site',
            label: t('project.cta.open_site'),
            ariaLabel: t('project.site_choice.title'),
            onClick: event => {
              handleCompanyLinkClick()
              openSiteChoice(event)
            },
            icon: <ExternalArrowIcon />,
          }
        : {
            id: 'open-site',
            label: t('project.cta.open_site'),
            ariaLabel: `${t('project.cta.open_site')}: ${project.company ?? project.title}`,
            href: project.companyLink,
            external: true,
            onClick: handleCompanyLinkClick,
            icon: <ExternalArrowIcon />,
          },
    )
  }
  actionBarItems.push({
    id: 'contact',
    label: t('project.cta.contact'),
    tone: 'primary',
    href: getMailtoUrl(),
    icon: <MailIcon />,
  })

  const actionBar = (
    <FloatingActionBar
      actions={actionBarItems}
      surface="light"
      className="expanded-fab"
      ariaLabel={t('project.cta.contact')}
    />
  )

  const siteChoice = siteChoiceOpen && siteLinks && (
    <SiteChoicePopover
      links={siteLinks}
      origin={siteChoiceOrigin.current}
      projectId={project.id}
      onClose={() => setSiteChoiceOpen(false)}
    />
  )

  const heroSection = images.length > 0 && (
    <div className="expanded-modal-panel__hero">
      <img src={images[0]} alt={project.title} decoding="async" />
      <div className="expanded-hero-gradient" aria-hidden />
      <div className="expanded-hero-title-overlay">
        <div className="expanded-hero-title-row">
          <h1 id="expanded-project-title">{project.title}</h1>
          {project.year && <span className="expanded-hero-year">{project.year}</span>}
        </div>
        {project.context && project.id !== 1 && (
          <div className="expanded-hero-meta">
            <span className="expanded-hero-context-chip">
              {t(`project.context.${project.context}`)}
            </span>
            <span>
              {[
                project.client,
                project.teamSize != null
                  ? project.teamSize <= 1
                    ? t('project.meta.team.solo')
                    : t('project.meta.team.value').replace('{n}', String(project.teamSize))
                  : null,
                project.projectDetails?.duration,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
        )}
        {companyLine}
      </div>
    </div>
  )

  const contentSection = (
    <div className="expanded-modal-panel__content" id="expanded-project-content-section">
      {project.projectDetails && <ProjectDetailsContent details={project.projectDetails} />}
    </div>
  )

  const gallerySection = images.length > 1 && (
    <section className="expanded-modal-gallery" aria-label={t('match.expanded.section.gallery')}>
      <h2 className="expanded-modal-gallery-title">{t('match.expanded.section.gallery')}</h2>
      <div className="expanded-modal-gallery-grid">
        {images.slice(1).map((imageUrl, index) => (
          <img
            key={index}
            {...getResponsiveImageProps(imageUrl)}
            alt={`${project.title} - ${t('aria.image_number').replace('{number}', (index + 2).toString())}`}
            className="expanded-modal-gallery-img"
            loading="lazy"
            decoding="async"
          />
        ))}
      </div>
    </section>
  )

  const ctaSection = (
    <div id="expanded-project-cta-section" className="expanded-modal-cta">
      <h2 className="expanded-modal-cta-title">{t('match.expanded.cta.title')}</h2>
      {/* No button of its own: the action bar below carries the same mail,
          and two identical calls to action one on top of the other is not a
          stronger invitation, it is a louder one. */}
      <p className="expanded-modal-cta-description">{t('match.expanded.cta.description')}</p>
    </div>
  )

  if (isDesktop) {
    return (
      <>
        <motion.div
          className="expanded-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={BACKDROP_FADE}
          onClick={onClose}
          aria-hidden
        />
        <div className="expanded-modal-wrap">
          <motion.div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="expanded-project-title"
            id="expanded-project-view-container"
            className="expanded-modal-panel"
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={reduceMotion ? BACKDROP_FADE : PANEL_SPRING}
            onClick={e => e.stopPropagation()}
          >
            {renderCloseButton('expanded-modal-close')}
            {/* Two panes, one scroller: the image holds still in the left cell
                while the reading column scrolls on the right. Before this both
                were rows of one scroller, so the hero stretched to the height
                of the text (1800px in a panel showing 810) and opened on a
                random crop with the title far below the fold. */}
            {heroSection}
            <div className="expanded-modal-scroller">
              {contentSection}
              {gallerySection}
              {ctaSection}
              {actionBar}
            </div>
            {siteChoice}
          </motion.div>
        </div>
      </>
    )
  }

  return (
    <>
      <motion.div
        className="expanded-backdrop"
        style={{ opacity: sheetBackdropOpacity }}
        exit={{ opacity: 0 }}
        transition={BACKDROP_FADE}
        onClick={onClose}
      />
      {/* In from the bottom, out to the bottom, and draggable along that same
          path: the sheet is one object that moves on one axis. Content
          scrolls inside it; the hero at the top is the handle. */}
      <motion.div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={project.title}
        id="expanded-project-view-container"
        data-scrollable="true"
        className="expanded-sheet"
        style={{ y: sheetY }}
        initial={reduceMotion ? { opacity: 0 } : { y: offscreenY }}
        animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
        exit={reduceMotion ? { opacity: 0 } : { y: offscreenY }}
        transition={reduceMotion ? BACKDROP_FADE : SHEET_SPRING}
        drag={reduceMotion ? false : 'y'}
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        // Pulling up past the top meets a stiff rubber band: there is nothing
        // more up there. Pulling down follows the finger 1:1.
        dragElastic={{ top: 0.08, bottom: 1 }}
        dragMomentum={false}
        onDragEnd={onSheetDragEnd}
        onClick={e => e.stopPropagation()}
      >
        <div id="expanded-project-view-content" className="expanded-sheet-inner">
          {renderCloseButton('expanded-sheet-close')}
          {images.length > 0 && (
            <div
              id="expanded-project-hero-section"
              className="expanded-sheet-handle expanded-sheet__hero"
              onPointerDown={startSheetDrag}
            >
              <div className="expanded-sheet-grabber" aria-hidden="true" />
              <img src={images[0]} alt={project.title} decoding="async" />
              <div className="expanded-sheet__hero-gradient" />
              <div id="expanded-project-title-overlay" className="expanded-sheet__title-overlay">
                <div className="expanded-hero-title-row">
                  <h1 className="expanded-sheet__title">{project.title}</h1>
                  {project.year && <span className="expanded-sheet__year">{project.year}</span>}
                </div>
                {companyLine}
              </div>
            </div>
          )}
          <div className="expanded-sheet__body">
            {project.projectDetails && <ProjectDetailsContent details={project.projectDetails} />}
            {gallerySection}
            {ctaSection}
          </div>
        </div>
        {actionBar}
        {siteChoice}
      </motion.div>
    </>
  )
})

ExpandedProjectView.displayName = 'ExpandedProjectView'

export default ExpandedProjectView
