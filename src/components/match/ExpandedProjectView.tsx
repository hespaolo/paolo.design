import { memo, useEffect, useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { SwipeItem } from './types'
import { useI18n } from '../../i18n'
import Button from '../common/Button'
import { getMailtoUrl } from '../../config/contact'
import { trackClick } from '../../utils/analytics'
import { getResponsiveImageProps } from '../../utils/imageVariants'
import { renderRichText } from '../../utils/renderRichText'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import SiteChoicePopover from '../project/SiteChoicePopover'
import { getProjectSiteLinks } from '../../config/projectSiteLinks'
import './ExpandedProjectView.css'

const DESKTOP_BREAKPOINT = 1024

interface ExpandedProjectViewProps {
  project: SwipeItem | null
  onClose: () => void
}

const ExpandedProjectView = memo(({ project, onClose }: ExpandedProjectViewProps) => {
  const { t } = useI18n()
  const [isDesktop, setIsDesktop] = useState(false)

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

  useEffect(() => {
    if (project) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [project])

  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && project) onClose()
    },
    [project, onClose],
  )

  useEffect(() => {
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [handleEscape])

  // Trap focus inside the dialog (desktop panel and mobile sheet alike) and
  // restore it to the trigger on close.
  useFocusTrap(modalRef, !!project)

  if (!project) return null

  const images = project.imageUrls || (project.imageUrl ? [project.imageUrl] : [])

  const stepsContent = project.projectDetails?.steps?.length ? (
    <div>
      <h3
        style={{
          fontSize: 'var(--dt-typography-fontSize-lg)',
          fontWeight: 600,
          color: 'var(--dt-color-semantic-text-primary)',
          marginBottom: 'var(--dt-spacing-6)',
        }}
      >
        {t('match.expanded.section.steps')}
      </h3>
      <ol
        style={{
          listStyle: 'none',
          padding: 0,
          margin: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--dt-spacing-8)',
        }}
      >
        {project.projectDetails.steps.map((step, index) => (
          <li key={index} style={{ display: 'flex', gap: 'var(--dt-spacing-4)' }}>
            <span
              aria-hidden
              style={{
                flexShrink: 0,
                width: 28,
                height: 28,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                fontSize: 'var(--dt-typography-fontSize-sm)',
                fontWeight: 600,
                background: 'var(--dt-color-semantic-background-secondary)',
                color: 'var(--dt-color-semantic-text-primary)',
              }}
            >
              {index + 1}
            </span>
            <div>
              <h4
                style={{
                  margin: 0,
                  fontWeight: 600,
                  color: 'var(--dt-color-semantic-text-primary)',
                }}
              >
                {step.title}
              </h4>
              <p
                style={{
                  margin: 'var(--dt-spacing-1) 0 0',
                  lineHeight: 1.6,
                  color: 'var(--dt-color-semantic-text-secondary)',
                  whiteSpace: 'pre-line',
                }}
              >
                {renderRichText(step.content)}
              </p>
              {step.link && (
                <a
                  href={step.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    marginTop: 'var(--dt-spacing-2)',
                    fontWeight: 600,
                    color: 'var(--dt-color-semantic-text-primary)',
                    textDecoration: 'underline',
                    textUnderlineOffset: 3,
                  }}
                >
                  {step.linkLabel ?? step.link} ↗
                </a>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  ) : null

  const heroSection = (
    <>
      {images.length > 0 && (
        <div className="expanded-modal-panel__hero">
          <img src={images[0]} alt={project.title} decoding="async" />
          <div className="expanded-hero-gradient" aria-hidden />
          <div className="expanded-hero-title-overlay">
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: 'var(--dt-spacing-4)',
                marginBottom: 'var(--dt-spacing-2)',
              }}
            >
              <h1 id="expanded-project-title">{project.title}</h1>
              {project.year && <span className="expanded-hero-year">{project.year}</span>}
            </div>
            {project.context && project.id !== 1 && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 'var(--dt-spacing-2)',
                  marginBottom: 'var(--dt-spacing-2)',
                  fontSize: 'var(--dt-typography-fontSize-sm)',
                  opacity: 0.9,
                }}
              >
                <span
                  style={{
                    padding: 'var(--dt-spacing-1) var(--dt-spacing-3)',
                    borderRadius: 'var(--dt-border-radius-button)',
                    border: '1px solid rgba(255,255,255,0.4)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    fontSize: 'var(--dt-typography-fontSize-xs)',
                    fontWeight: 600,
                  }}
                >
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
            {project.company && !project.companyLink && (
              <div style={{ fontSize: 'var(--dt-typography-fontSize-lg)', opacity: 0.9 }}>
                {project.company}
              </div>
            )}
            {project.companyLink && (
              <a
                href={project.companyLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={event => {
                  handleCompanyLinkClick()
                  if (siteLinks) openSiteChoice(event)
                }}
                className="expanded-hero-visit-link"
              >
                <span>{project.company || 'Visit Project'}</span>
                <svg
                  aria-hidden="true"
                  focusable="false"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  width={16}
                  height={16}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                  />
                </svg>
              </a>
            )}
          </div>
        </div>
      )}
    </>
  )

  const contentSection = (
    <div className="expanded-modal-panel__content" id="expanded-project-content-section">
      {project.projectDetails && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--dt-spacing-14)' }}>
          {project.projectDetails.description && (
            <p
              style={{
                color: 'var(--dt-color-semantic-text-secondary)',
                lineHeight: 1.6,
                fontSize: 'var(--dt-typography-fontSize-lg)',
                whiteSpace: 'pre-line',
                margin: 0,
              }}
            >
              {renderRichText(project.projectDetails.description)}
            </p>
          )}
          {project.projectDetails.role && (
            <p
              style={{
                color: 'var(--dt-color-semantic-text-secondary)',
                lineHeight: 1.6,
                whiteSpace: 'pre-line',
                margin: 0,
              }}
            >
              {renderRichText(project.projectDetails.role)}
            </p>
          )}
          {stepsContent}
          {project.projectDetails.technologies &&
            project.projectDetails.technologies.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--dt-spacing-2)' }}>
                {project.projectDetails.technologies.map((tech, index) => (
                  <span
                    key={index}
                    style={{
                      padding: 'var(--dt-spacing-2) var(--dt-spacing-4)',
                      background: 'var(--dt-color-semantic-background-secondary)',
                      borderRadius: 'var(--dt-border-radius-button)',
                      fontSize: 'var(--dt-typography-fontSize-sm)',
                      fontWeight: 500,
                      color: 'var(--dt-color-semantic-text-secondary)',
                    }}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
          {project.projectDetails.achievements &&
            project.projectDetails.achievements.length > 0 && (
              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--dt-spacing-4)',
                }}
              >
                {project.projectDetails.achievements.map((achievement, index) => (
                  <li
                    key={index}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 'var(--dt-spacing-4)',
                    }}
                  >
                    <svg
                      style={{
                        width: 20,
                        height: 20,
                        color: 'var(--dt-color-semantic-text-accentGreen)',
                        flexShrink: 0,
                        marginTop: 4,
                      }}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span
                      style={{ color: 'var(--dt-color-semantic-text-secondary)', lineHeight: 1.6 }}
                    >
                      {achievement}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          {project.projectDetails.hobbies && project.projectDetails.hobbies.length > 0 && (
            <div>
              <h3
                style={{
                  fontSize: 'var(--dt-typography-fontSize-lg)',
                  fontWeight: 600,
                  color: 'var(--dt-color-semantic-text-primary)',
                  marginBottom: 'var(--dt-spacing-4)',
                }}
              >
                {t('match.expanded.section.hobbies')}
              </h3>
              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--dt-spacing-4)',
                }}
              >
                {project.projectDetails.hobbies.map((hobby, index) => (
                  <li
                    key={index}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 'var(--dt-spacing-4)',
                    }}
                  >
                    <svg
                      style={{
                        width: 20,
                        height: 20,
                        color: '#3b82f6',
                        flexShrink: 0,
                        marginTop: 4,
                      }}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span
                      style={{ color: 'var(--dt-color-semantic-text-secondary)', lineHeight: 1.6 }}
                    >
                      {hobby}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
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
      <p className="expanded-modal-cta-description">{t('match.expanded.cta.description')}</p>
      <a href={getMailtoUrl()} style={{ textDecoration: 'none' }}>
        <Button variant="primary" size="md" trackingLabel="expanded-project-email">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ marginRight: '8px' }}
          >
            <path
              d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M22 6L12 13L2 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{t('common.cta.email')}</span>
        </Button>
      </a>
    </div>
  )

  if (isDesktop) {
    return (
      <AnimatePresence>
        <motion.div
          className="expanded-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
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
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleClose}
              className="expanded-modal-close"
              aria-label={t('aria.close')}
            >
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
            </button>
            <div className="expanded-modal-scroller">
              <div className="expanded-modal-top-row">
                {heroSection}
                {contentSection}
              </div>
              {gallerySection}
              {ctaSection}
            </div>
            {siteChoiceOpen && siteLinks && (
              <SiteChoicePopover
                links={siteLinks}
                origin={siteChoiceOrigin.current}
                projectId={project.id}
                onClose={() => setSiteChoiceOpen(false)}
              />
            )}
          </motion.div>
        </div>
      </AnimatePresence>
    )
  }

  return (
    <AnimatePresence>
      <motion.div
        className="expanded-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={project.title}
        id="expanded-project-view-container"
        data-scrollable="true"
        className="expanded-sheet"
        initial={{ scale: 0.9, opacity: 0, y: 50 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 50 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        onClick={e => e.stopPropagation()}
      >
        <div id="expanded-project-view-content" className="expanded-sheet-inner">
          <button
            type="button"
            onClick={handleClose}
            className="expanded-sheet-close"
            aria-label={t('aria.close')}
          >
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
          </button>
          {images.length > 0 && (
            <div
              id="expanded-project-hero-section"
              style={{
                position: 'relative',
                width: '100%',
                height: '60vh',
                minHeight: 500,
                overflow: 'hidden',
              }}
            >
              <img
                src={images[0]}
                alt={project.title}
                decoding="async"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.2) 50%, transparent 100%)',
                }}
              />
              <div
                id="expanded-project-title-overlay"
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: 'var(--dt-spacing-8)',
                  color: 'white',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: 'var(--dt-spacing-4)',
                    marginBottom: 'var(--dt-spacing-2)',
                  }}
                >
                  <h1
                    style={{
                      fontSize: 'var(--dt-typography-fontSize-4xl)',
                      fontWeight: 700,
                      margin: 0,
                      textShadow: '0 2px 8px rgba(0,0,0,0.4)',
                    }}
                  >
                    {project.title}
                  </h1>
                  {project.year && (
                    <span
                      style={{
                        fontSize: 'var(--dt-typography-fontSize-2xl)',
                        fontWeight: 500,
                        opacity: 0.9,
                      }}
                    >
                      {project.year}
                    </span>
                  )}
                </div>
                {project.company && !project.companyLink && (
                  <div style={{ fontSize: 'var(--dt-typography-fontSize-lg)', opacity: 0.9 }}>
                    {project.company}
                  </div>
                )}
                {project.companyLink && (
                  <a
                    href={project.companyLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 'var(--dt-spacing-2)',
                      marginTop: 'var(--dt-spacing-4)',
                      padding: 'var(--dt-spacing-2) var(--dt-spacing-4)',
                      background: 'rgba(255,255,255,0.2)',
                      backdropFilter: 'blur(var(--dt-effect-blur-sm))',
                      borderRadius: 'var(--dt-border-radius-button)',
                      border: '1px solid rgba(255,255,255,0.3)',
                      color: 'white',
                      fontSize: 'var(--dt-typography-fontSize-sm)',
                      fontWeight: 500,
                      textDecoration: 'none',
                    }}
                    onClick={event => {
                      handleCompanyLinkClick()
                      if (siteLinks) openSiteChoice(event)
                    }}
                  >
                    {project.company || 'Visit Project'}
                    <svg
                      aria-hidden="true"
                      focusable="false"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                      width={16}
                      height={16}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                      />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          )}
          <div
            style={{
              maxWidth: '56rem',
              margin: '0 auto',
              padding: 'var(--dt-spacing-6) var(--dt-spacing-6) var(--dt-spacing-12)',
            }}
          >
            {project.projectDetails && (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: 'var(--dt-spacing-14)' }}
              >
                {project.projectDetails.description && (
                  <p
                    style={{
                      color: 'var(--dt-color-semantic-text-secondary)',
                      lineHeight: 1.6,
                      fontSize: 'var(--dt-typography-fontSize-lg)',
                      whiteSpace: 'pre-line',
                      margin: 0,
                    }}
                  >
                    {renderRichText(project.projectDetails.description)}
                  </p>
                )}
                {project.projectDetails.role && (
                  <p
                    style={{
                      color: 'var(--dt-color-semantic-text-secondary)',
                      lineHeight: 1.6,
                      whiteSpace: 'pre-line',
                      margin: 0,
                    }}
                  >
                    {renderRichText(project.projectDetails.role)}
                  </p>
                )}
                {stepsContent}
                {project.projectDetails.technologies &&
                  project.projectDetails.technologies.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--dt-spacing-2)' }}>
                      {project.projectDetails.technologies.map((tech, index) => (
                        <span
                          key={index}
                          style={{
                            padding: 'var(--dt-spacing-2) var(--dt-spacing-4)',
                            background: 'var(--dt-color-semantic-background-secondary)',
                            borderRadius: 'var(--dt-border-radius-button)',
                            fontSize: 'var(--dt-typography-fontSize-sm)',
                            fontWeight: 500,
                            color: 'var(--dt-color-semantic-text-secondary)',
                          }}
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                {project.projectDetails.achievements &&
                  project.projectDetails.achievements.length > 0 && (
                    <ul
                      style={{
                        listStyle: 'none',
                        padding: 0,
                        margin: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--dt-spacing-4)',
                      }}
                    >
                      {project.projectDetails.achievements.map((achievement, index) => (
                        <li
                          key={index}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 'var(--dt-spacing-4)',
                          }}
                        >
                          <svg
                            style={{
                              width: 20,
                              height: 20,
                              color: 'var(--dt-color-semantic-text-accentGreen)',
                              flexShrink: 0,
                              marginTop: 4,
                            }}
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span
                            style={{
                              color: 'var(--dt-color-semantic-text-secondary)',
                              lineHeight: 1.6,
                            }}
                          >
                            {achievement}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                {project.projectDetails.hobbies && project.projectDetails.hobbies.length > 0 && (
                  <div>
                    <h3
                      style={{
                        fontSize: 'var(--dt-typography-fontSize-lg)',
                        fontWeight: 600,
                        color: 'var(--dt-color-semantic-text-primary)',
                        marginBottom: 'var(--dt-spacing-4)',
                      }}
                    >
                      {t('match.expanded.section.hobbies')}
                    </h3>
                    <ul
                      style={{
                        listStyle: 'none',
                        padding: 0,
                        margin: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--dt-spacing-4)',
                      }}
                    >
                      {project.projectDetails.hobbies.map((hobby, index) => (
                        <li
                          key={index}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 'var(--dt-spacing-4)',
                          }}
                        >
                          <svg
                            style={{
                              width: 20,
                              height: 20,
                              color: '#3b82f6',
                              flexShrink: 0,
                              marginTop: 4,
                            }}
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span
                            style={{
                              color: 'var(--dt-color-semantic-text-secondary)',
                              lineHeight: 1.6,
                            }}
                          >
                            {hobby}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {gallerySection}
            {ctaSection}
          </div>
        </div>
        {siteChoiceOpen && siteLinks && (
          <SiteChoicePopover
            links={siteLinks}
            origin={siteChoiceOrigin.current}
            projectId={project.id}
            onClose={() => setSiteChoiceOpen(false)}
          />
        )}
      </motion.div>
    </AnimatePresence>
  )
})

ExpandedProjectView.displayName = 'ExpandedProjectView'

export default ExpandedProjectView
