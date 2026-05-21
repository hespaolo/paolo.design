import { memo, useEffect, useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { SwipeItem } from './types'
import { useI18n } from '../../i18n'
import Button from '../common/Button'
import { getMailtoUrl } from '../../config/contact'
import { trackClick } from '../../utils/analytics'
import './ExpandedProjectView.css'

const DESKTOP_BREAKPOINT = 1024

interface ExpandedProjectViewProps {
  project: SwipeItem | null
  onClose: () => void
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  return Array.from(container.querySelectorAll<HTMLElement>(selector))
}

const ExpandedProjectView = memo(({ project, onClose }: ExpandedProjectViewProps) => {
  const { t } = useI18n()
  const [isDesktop, setIsDesktop] = useState(false)
  const modalRef = useRef<HTMLDivElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)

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
    [project, onClose]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [handleEscape])

  useEffect(() => {
    if (!project || !isDesktop) return
    previousActiveElement.current = document.activeElement as HTMLElement | null
    const el = modalRef.current
    if (!el) return
    const focusable = getFocusableElements(el)
    const first = focusable[0]
    if (first) {
      requestAnimationFrame(() => first.focus())
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !el.contains(document.activeElement)) return
      const focusable = getFocusableElements(el)
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (previousActiveElement.current?.focus) {
        previousActiveElement.current.focus()
      }
    }
  }, [project, isDesktop])

  if (!project) return null

  const images = project.imageUrls || (project.imageUrl ? [project.imageUrl] : [])

  const heroSection = (
    <>
      {images.length > 0 && (
        <div className="expanded-modal-panel__hero">
          <img src={images[0]} alt={project.title} decoding="async" />
          <div className="expanded-hero-gradient" aria-hidden />
          <div className="expanded-hero-title-overlay">
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--dt-spacing-4)', marginBottom: 'var(--dt-spacing-2)' }}>
              <h1 id="expanded-project-title">{project.title}</h1>
              {project.year && <span className="expanded-hero-year">{project.year}</span>}
            </div>
            {project.company && !project.companyLink && <div style={{ fontSize: 'var(--dt-typography-fontSize-lg)', opacity: 0.9 }}>{project.company}</div>}
            {project.companyLink && (
              <a
                href={project.companyLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleCompanyLinkClick}
                className="expanded-hero-visit-link"
              >
                <span>{project.company || 'Visit Project'}</span>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" width={16} height={16}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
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
            <p style={{ color: 'var(--dt-color-semantic-text-secondary)', lineHeight: 1.6, fontSize: 'var(--dt-typography-fontSize-lg)', whiteSpace: 'pre-line', margin: 0 }}>
              {project.projectDetails.description}
            </p>
          )}
          {project.projectDetails.role && (
            <p style={{ color: 'var(--dt-color-semantic-text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-line', margin: 0 }}>
              {project.projectDetails.role}
            </p>
          )}
          {project.projectDetails.technologies && project.projectDetails.technologies.length > 0 && (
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
          {project.projectDetails.achievements && project.projectDetails.achievements.length > 0 && (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--dt-spacing-4)' }}>
              {project.projectDetails.achievements.map((achievement, index) => (
                <li key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--dt-spacing-4)' }}>
                  <svg style={{ width: 20, height: 20, color: 'var(--dt-color-semantic-text-accentGreen)', flexShrink: 0, marginTop: 4 }} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span style={{ color: 'var(--dt-color-semantic-text-secondary)', lineHeight: 1.6 }}>{achievement}</span>
                </li>
              ))}
            </ul>
          )}
          {project.projectDetails.hobbies && project.projectDetails.hobbies.length > 0 && (
            <div>
              <h3 style={{ fontSize: 'var(--dt-typography-fontSize-lg)', fontWeight: 600, color: 'var(--dt-color-semantic-text-primary)', marginBottom: 'var(--dt-spacing-4)' }}>
                {t('match.expanded.section.hobbies')}
              </h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--dt-spacing-4)' }}>
                {project.projectDetails.hobbies.map((hobby, index) => (
                  <li key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--dt-spacing-4)' }}>
                    <svg style={{ width: 20, height: 20, color: '#3b82f6', flexShrink: 0, marginTop: 4 }} fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                    </svg>
                    <span style={{ color: 'var(--dt-color-semantic-text-secondary)', lineHeight: 1.6 }}>{hobby}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {images.length > 1 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--dt-spacing-4)', paddingTop: 'var(--dt-spacing-4)' }}>
              {images.slice(1).map((imageUrl, index) => (
                <img
                  key={index}
                  src={imageUrl}
                  alt={`${project.title} - ${t('aria.image_number').replace('{number}', (index + 2).toString())}`}
                  style={{ width: '100%', height: 'auto', borderRadius: 'var(--dt-border-radius-sm)', boxShadow: 'var(--dt-shadow-md)', objectFit: 'cover' }}
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </div>
          )}
        </div>
      )}
      <div id="expanded-project-cta-section" style={{ marginTop: 'var(--dt-spacing-16)', marginBottom: 'var(--dt-spacing-12)', paddingTop: 'var(--dt-spacing-12)', borderTop: '1px solid var(--dt-color-semantic-border-instagram)', textAlign: 'center' }}>
        <h2 style={{ fontSize: 'var(--dt-typography-fontSize-3xl)', fontWeight: 600, marginBottom: 'var(--dt-spacing-4)', color: 'var(--dt-color-semantic-text-primary)' }}>
          {t('match.expanded.cta.title')}
        </h2>
        <p style={{ color: 'var(--dt-color-semantic-text-secondary)', marginBottom: 'var(--dt-spacing-8)', maxWidth: '42rem', marginLeft: 'auto', marginRight: 'auto' }}>
          {t('match.expanded.cta.description')}
        </p>
        <a href={getMailtoUrl()} style={{ textDecoration: 'none' }}>
          <Button variant="primary" trackingLabel="expanded-project-email">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '8px' }}>
              <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M22 6L12 13L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{t('common.cta.email')}</span>
          </Button>
        </a>
      </div>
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
        <div className="expanded-modal-wrap" aria-hidden>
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
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleClose}
              className="expanded-modal-close"
              aria-label={t('aria.close')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" width={24} height={24}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            {heroSection}
            {contentSection}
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
        id="expanded-project-view-container"
        data-scrollable="true"
        className="expanded-sheet"
        initial={{ scale: 0.9, opacity: 0, y: 50 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 50 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div id="expanded-project-view-content" className="expanded-sheet-inner">
          <button
            type="button"
            onClick={handleClose}
            className="expanded-sheet-close"
            aria-label={t('aria.close')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" width={24} height={24}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          {images.length > 0 && (
            <div id="expanded-project-hero-section" style={{ position: 'relative', width: '100%', height: '60vh', minHeight: 500, overflow: 'hidden' }}>
              <img src={images[0]} alt={project.title} decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.2) 50%, transparent 100%)' }} />
              <div id="expanded-project-title-overlay" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 'var(--dt-spacing-8)', color: 'white' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--dt-spacing-4)', marginBottom: 'var(--dt-spacing-2)' }}>
                  <h1 style={{ fontSize: 'var(--dt-typography-fontSize-4xl)', fontWeight: 700, margin: 0, textShadow: '0 2px 8px rgba(0,0,0,0.4)' }}>{project.title}</h1>
                  {project.year && <span style={{ fontSize: 'var(--dt-typography-fontSize-2xl)', fontWeight: 500, opacity: 0.9 }}>{project.year}</span>}
                </div>
                {project.company && !project.companyLink && <div style={{ fontSize: 'var(--dt-typography-fontSize-lg)', opacity: 0.9 }}>{project.company}</div>}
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
                  >
                    {project.company || 'Visit Project'}
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" width={16} height={16}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          )}
          <div style={{ maxWidth: '56rem', margin: '0 auto', padding: 'var(--dt-spacing-6) var(--dt-spacing-6) var(--dt-spacing-12)' }}>
            {project.projectDetails && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--dt-spacing-14)' }}>
                {project.projectDetails.description && (
                  <p style={{ color: 'var(--dt-color-semantic-text-secondary)', lineHeight: 1.6, fontSize: 'var(--dt-typography-fontSize-lg)', whiteSpace: 'pre-line', margin: 0 }}>
                    {project.projectDetails.description}
                  </p>
                )}
                {project.projectDetails.role && (
                  <p style={{ color: 'var(--dt-color-semantic-text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-line', margin: 0 }}>
                    {project.projectDetails.role}
                  </p>
                )}
                {project.projectDetails.technologies && project.projectDetails.technologies.length > 0 && (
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
                {project.projectDetails.achievements && project.projectDetails.achievements.length > 0 && (
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--dt-spacing-4)' }}>
                    {project.projectDetails.achievements.map((achievement, index) => (
                      <li key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--dt-spacing-4)' }}>
                        <svg style={{ width: 20, height: 20, color: 'var(--dt-color-semantic-text-accentGreen)', flexShrink: 0, marginTop: 4 }} fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span style={{ color: 'var(--dt-color-semantic-text-secondary)', lineHeight: 1.6 }}>{achievement}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {project.projectDetails.hobbies && project.projectDetails.hobbies.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: 'var(--dt-typography-fontSize-lg)', fontWeight: 600, color: 'var(--dt-color-semantic-text-primary)', marginBottom: 'var(--dt-spacing-4)' }}>
                      {t('match.expanded.section.hobbies')}
                    </h3>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--dt-spacing-4)' }}>
                      {project.projectDetails.hobbies.map((hobby, index) => (
                        <li key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--dt-spacing-4)' }}>
                          <svg style={{ width: 20, height: 20, color: '#3b82f6', flexShrink: 0, marginTop: 4 }} fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                          </svg>
                          <span style={{ color: 'var(--dt-color-semantic-text-secondary)', lineHeight: 1.6 }}>{hobby}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {images.length > 1 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--dt-spacing-4)', paddingTop: 'var(--dt-spacing-4)' }}>
                    {images.slice(1).map((imageUrl, index) => (
                      <img
                        key={index}
                        src={imageUrl}
                        alt={`${project.title} - ${t('aria.image_number').replace('{number}', (index + 2).toString())}`}
                        style={{ width: '100%', height: 'auto', borderRadius: 'var(--dt-border-radius-sm)', boxShadow: 'var(--dt-shadow-md)', objectFit: 'cover' }}
                        loading="lazy"
                        decoding="async"
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
            <div style={{ marginTop: 'var(--dt-spacing-16)', marginBottom: 'var(--dt-spacing-12)', paddingTop: 'var(--dt-spacing-12)', borderTop: '1px solid var(--dt-color-semantic-border-instagram)', textAlign: 'center' }}>
              <h2 style={{ fontSize: 'var(--dt-typography-fontSize-3xl)', fontWeight: 600, marginBottom: 'var(--dt-spacing-4)', color: 'var(--dt-color-semantic-text-primary)' }}>
                {t('match.expanded.cta.title')}
              </h2>
              <p style={{ color: 'var(--dt-color-semantic-text-secondary)', marginBottom: 'var(--dt-spacing-8)', maxWidth: '42rem', marginLeft: 'auto', marginRight: 'auto' }}>
                {t('match.expanded.cta.description')}
              </p>
              <a href={getMailtoUrl()} style={{ textDecoration: 'none' }}>
                <Button variant="primary" trackingLabel="expanded-project-email">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '8px' }}>
                    <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M22 6L12 13L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>{t('common.cta.email')}</span>
                </Button>
              </a>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
})

ExpandedProjectView.displayName = 'ExpandedProjectView'

export default ExpandedProjectView
