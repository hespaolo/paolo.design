import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useI18n } from '../../i18n'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { getResponsiveImageProps } from '../../utils/imageVariants'
import { renderRichText } from '../../utils/renderRichText'
import { trackClick } from '../../utils/analytics'
import Button from '../common/Button'
import Chip from '../ui/Chip'
import Eyebrow from '../ui/Eyebrow'
import './ProjectStoryCard.css'

/** Extra images beyond the cover shown as their own panel — keeps the story short. */
const MAX_IMAGE_PANELS = 4
/** Technology chips shown on the text panel. */
const MAX_CHIPS = 4

export interface StoryProject {
  id: number
  year: number
  category: string | null
  company: string
  companyLink: string
  imageUrls: string[]
}

/** Where the card sat on screen when it was tapped — the shell grows out of it. */
export interface StoryOrigin {
  top: number
  left: number
  width: number
  height: number
}

interface ProjectStoryCardProps {
  project: StoryProject | null
  origin: StoryOrigin | null
  onClose: () => void
  onOpenProject: (project: StoryProject) => void
}

type Panel =
  | { kind: 'cover'; image: string }
  | { kind: 'text' }
  | { kind: 'image'; image: string; index: number }

const ProjectStoryCard = memo(
  ({ project, origin, onClose, onOpenProject }: ProjectStoryCardProps) => {
    const { t } = useI18n()
    const reduce = useReducedMotion()
    const dialogRef = useRef<HTMLDivElement>(null)
    const trackRef = useRef<HTMLDivElement>(null)
    const [activePanel, setActivePanel] = useState(0)

    const isOpen = project !== null

    useFocusTrap(dialogRef, isOpen)

    // Lock the page behind the card; the panel track does its own scrolling.
    useEffect(() => {
      if (!isOpen) return
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = ''
      }
    }, [isOpen])

    useEffect(() => {
      if (!isOpen) return
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose()
      }
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }, [isOpen, onClose])

    // A fresh project always starts on its cover.
    useEffect(() => {
      setActivePanel(0)
      trackRef.current?.scrollTo({ left: 0 })
    }, [project?.id])

    const panels: Panel[] = useMemo(() => {
      if (!project) return []
      const images = project.imageUrls
      const list: Panel[] = []
      if (images[0]) list.push({ kind: 'cover', image: images[0] })
      list.push({ kind: 'text' })
      images.slice(1, 1 + MAX_IMAGE_PANELS).forEach((image, i) => {
        list.push({ kind: 'image', image, index: i + 2 })
      })
      return list
    }, [project])

    const handleScroll = useCallback(() => {
      const track = trackRef.current
      if (!track || track.clientWidth === 0) return
      setActivePanel(Math.round(track.scrollLeft / track.clientWidth))
    }, [])

    const goToPanel = useCallback(
      (index: number) => {
        const track = trackRef.current
        if (!track) return
        track.scrollTo({ left: index * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' })
      },
      [reduce],
    )

    const handleClose = useCallback(() => {
      if (project) {
        trackClick('project-story-close', {
          source: 'project-story',
          project_id: project.id,
          project_name: t(`match.items.${project.id}.title`),
        })
      }
      onClose()
    }, [onClose, project, t])

    const handleOpenProject = useCallback(() => {
      if (!project) return
      onOpenProject(project)
    }, [onOpenProject, project])

    // Transform-only grow: the shell is already viewport-sized, so scaling it down
    // onto the tapped card's rect and releasing reads as "the card goes fullscreen"
    // without animating layout properties on every frame.
    const collapsed = useMemo(() => {
      if (!origin || typeof window === 'undefined') return { opacity: 0 }
      return {
        opacity: 0.6,
        x: origin.left,
        y: origin.top,
        scaleX: origin.width / window.innerWidth,
        scaleY: origin.height / window.innerHeight,
        borderRadius: 24,
      }
    }, [origin])

    const expanded = { opacity: 1, x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: 0 }

    const shellTransition = reduce
      ? { duration: 0.2 }
      : { type: 'spring' as const, damping: 30, stiffness: 260, mass: 0.9 }

    const subtitle = project ? t(`match.items.${project.id}.subtitle`) : ''
    const descriptionKey = project ? `match.items.${project.id}.projectDetails.description` : ''
    const description = project ? t(descriptionKey) : ''
    const hasDescription = Boolean(description) && description !== descriptionKey

    const chips = useMemo(() => {
      if (!project) return []
      const out: string[] = []
      for (let i = 0; i < MAX_CHIPS; i++) {
        const key = `match.items.${project.id}.projectDetails.technologies.${i}`
        const value = t(key)
        if (value === key) break
        out.push(value)
      }
      return out
    }, [project, t])

    // Portalled to <body>: the projects section animates its children with
    // transforms, which would otherwise become the containing block for the
    // position: fixed shell.
    return createPortal(
      <AnimatePresence>
        {project && (
          <>
            <motion.div
              className="psc-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={handleClose}
              aria-hidden
            />
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={t(`match.items.${project.id}.title`)}
              className="psc-shell"
              initial={reduce ? { opacity: 0 } : collapsed}
              animate={expanded}
              exit={reduce ? { opacity: 0 } : collapsed}
              transition={shellTransition}
            >
              <motion.div
                className="psc-inner"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={reduce ? { duration: 0.15 } : { delay: 0.14, duration: 0.28 }}
              >
                <button
                  type="button"
                  className="psc-close"
                  onClick={handleClose}
                  aria-label={t('aria.close')}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>

                <div
                  ref={trackRef}
                  className="psc-track"
                  onScroll={handleScroll}
                  tabIndex={0}
                  aria-label={t('home.projects.story.panels')}
                >
                  {panels.map((panel, i) => {
                    if (panel.kind === 'cover') {
                      return (
                        <section className="psc-panel psc-panel-cover" key="cover">
                          <img
                            {...getResponsiveImageProps(panel.image)}
                            alt=""
                            className="psc-panel-img"
                            decoding="async"
                          />
                          <div className="psc-cover-scrim" aria-hidden />
                          <div className="psc-cover-text">
                            <Eyebrow as="span" variant="tag" className="psc-cover-eyebrow">
                              {[project.category, project.year].filter(Boolean).join(' · ')}
                            </Eyebrow>
                            <h2 className="psc-cover-title">
                              {t(`match.items.${project.id}.title`)}
                            </h2>
                            <p className="psc-cover-subtitle">{subtitle}</p>
                          </div>
                        </section>
                      )
                    }

                    if (panel.kind === 'text') {
                      return (
                        <section className="psc-panel psc-panel-text" key="text">
                          <div className="psc-text-body">
                            <Eyebrow as="span" variant="tag" className="psc-text-eyebrow">
                              {t('home.projects.story.about')}
                            </Eyebrow>
                            <p className="psc-text-lead">
                              {hasDescription ? renderRichText(description) : subtitle}
                            </p>
                            {hasDescription && <p className="psc-text-sub">{subtitle}</p>}
                            {chips.length > 0 && (
                              <div className="psc-text-chips">
                                {chips.map((chip, n) => (
                                  <Chip key={n} variant="tech" className="psc-chip">
                                    {chip}
                                  </Chip>
                                ))}
                              </div>
                            )}
                          </div>
                        </section>
                      )
                    }

                    return (
                      <section className="psc-panel psc-panel-image" key={`img-${i}`}>
                        <img
                          {...getResponsiveImageProps(panel.image)}
                          alt={`${t(`match.items.${project.id}.title`)} — ${t('aria.image_number').replace('{number}', panel.index.toString())}`}
                          className="psc-panel-img"
                          loading="lazy"
                          decoding="async"
                        />
                      </section>
                    )
                  })}
                </div>

                <div className="psc-footer">
                  {panels.length > 1 && (
                    <div
                      className="psc-dots"
                      role="tablist"
                      aria-label={t('home.projects.story.panels')}
                    >
                      {panels.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          role="tab"
                          aria-selected={i === activePanel}
                          aria-label={`${i + 1} / ${panels.length}`}
                          className={`psc-dot${i === activePanel ? ' is-active' : ''}`}
                          onClick={() => goToPanel(i)}
                        />
                      ))}
                    </div>
                  )}
                  {/* Two ways forward and nothing else: read the case study, or
                    go and see the thing live. Closing is the corner button. */}
                  <div className="psc-actions">
                    <Button
                      variant="outline-light"
                      size="sm"
                      onClick={handleOpenProject}
                      trackingLabel="project-story-open-project"
                    >
                      {t('home.projects.story.more')}
                    </Button>
                    {project.companyLink && (
                      <a
                        className="psc-site-link"
                        href={project.companyLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          variant="outline-dark"
                          size="sm"
                          trackingLabel="project-story-open-site"
                        >
                          <span className="psc-site-label">
                            {t('project.cta.open_site')}
                            <svg
                              className="psc-site-icon"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M14 4h6v6" />
                              <path d="M20 4 11 13" />
                              <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
                            </svg>
                          </span>
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>,
      document.body,
    )
  },
)

ProjectStoryCard.displayName = 'ProjectStoryCard'

export default ProjectStoryCard
