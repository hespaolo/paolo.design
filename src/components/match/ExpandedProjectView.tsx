import { memo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { type SwipeItem } from './SwipeTinder'
import { useI18n } from '../../i18n'
import Button from '../common/Button'
import { getMailtoUrl } from '../../config/contact'

interface ExpandedProjectViewProps {
  project: SwipeItem | null
  onClose: () => void
}

const ExpandedProjectView = memo(({ project, onClose }: ExpandedProjectViewProps) => {
  const { t } = useI18n()
  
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

  if (!project) return null

  const images = project.imageUrls || (project.imageUrl ? [project.imageUrl] : [])

  return (
    <AnimatePresence>
      {project && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 z-50 backdrop-blur-sm"
          />

          {/* Expanded content */}
          <motion.div
            id="expanded-project-view-container"
            data-scrollable="true"
            initial={{ scale: 0.9, opacity: 0, y: 50 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 50 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-50 overflow-y-auto"
            style={{ 
              WebkitOverflowScrolling: 'touch',
              touchAction: 'pan-y',
              overscrollBehavior: 'contain'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div id="expanded-project-view-content" className="min-h-full bg-white">
              {/* Close button */}
              <button
                onClick={onClose}
                className="fixed right-6 z-[60] bg-white/90 hover:bg-white text-gray-900 rounded-full p-3 shadow-lg border border-gray-200 transition-all hover:scale-110 active:scale-95"
                style={{ top: 'calc(1.5rem + var(--alpha-banner-height, 0px))' }}
                aria-label={t('aria.close')}
              >
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  strokeWidth={2} 
                  stroke="currentColor" 
                  className="w-6 h-6"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* Hero image section */}
              {images.length > 0 && (
                <div id="expanded-project-hero-section" className="relative w-full h-[60vh] min-h-[500px] overflow-hidden">
                  <img
                    src={images[0]}
                    alt={project.title}
                    className="w-full h-full object-cover"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                  
                  {/* Project title overlay */}
                  <div id="expanded-project-title-overlay" className="absolute bottom-0 left-0 right-0 p-8 text-white">
                    <div className="flex items-baseline justify-between gap-4 mb-2">
                      <h1 className="text-4xl md:text-5xl font-bold drop-shadow-lg">{project.title}</h1>
                      {project.year && (
                        <span className="text-xl md:text-2xl font-medium opacity-90 drop-shadow-lg shrink-0">{project.year}</span>
                      )}
                    </div>
                    {project.company && !project.companyLink && (
                      <div className="text-lg opacity-90">
                        <span>{project.company}</span>
                      </div>
                    )}
                    {project.companyLink && (
                      <a 
                        href={project.companyLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 mt-3 px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full text-sm font-medium text-white transition-all hover:scale-105 active:scale-95 border border-white/30"
                      >
                        <span>{project.company || 'Visit Project'}</span>
                        <svg 
                          xmlns="http://www.w3.org/2000/svg" 
                          fill="none" 
                          viewBox="0 0 24 24" 
                          strokeWidth={2} 
                          stroke="currentColor" 
                          className="w-4 h-4"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                        </svg>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Content section */}
              <div id="expanded-project-content-section" className="max-w-4xl mx-auto px-6 pt-8 pb-12">
                {/* Project details */}
                {project.projectDetails && (
                  <div className="space-y-10">
                    {/* Description */}
                    {project.projectDetails.description && (
                      <p className="text-gray-700 leading-relaxed text-lg whitespace-pre-line">
                        {project.projectDetails.description}
                      </p>
                    )}

                    {/* Role */}
                    {project.projectDetails.role && (
                      <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {project.projectDetails.role}
                      </p>
                    )}

                    {/* Technologies */}
                    {project.projectDetails.technologies && project.projectDetails.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {project.projectDetails.technologies.map((tech, index) => (
                          <span
                            key={index}
                            className="px-4 py-2 bg-gray-100 rounded-full text-sm font-medium text-gray-700"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Achievements */}
                    {project.projectDetails.achievements && project.projectDetails.achievements.length > 0 && (
                      <ul className="space-y-3">
                        {project.projectDetails.achievements.map((achievement, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <svg 
                              className="w-5 h-5 text-green-500 mt-1 flex-shrink-0" 
                              fill="currentColor" 
                              viewBox="0 0 20 20"
                            >
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <span className="text-gray-700 leading-relaxed">{achievement}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Hobbies */}
                    {project.projectDetails.hobbies && project.projectDetails.hobbies.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('match.expanded.section.hobbies')}</h3>
                        <ul className="space-y-3">
                          {project.projectDetails.hobbies.map((hobby, index) => (
                            <li key={index} className="flex items-start gap-3">
                              <svg 
                                className="w-5 h-5 text-blue-500 mt-1 flex-shrink-0" 
                                fill="currentColor" 
                                viewBox="0 0 20 20"
                              >
                                <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                              </svg>
                              <span className="text-gray-700 leading-relaxed">{hobby}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Additional images */}
                    {images.length > 1 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                        {images.slice(1).map((imageUrl, index) => (
                          <motion.img
                            key={index}
                            src={imageUrl}
                            alt={`${project.title} - ${t('aria.image_number').replace('{number}', (index + 2).toString())}`}
                            className="w-full h-auto rounded-lg shadow-md object-cover"
                            loading="lazy"
                            decoding="async"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* CTA Section */}
                <div id="expanded-project-cta-section" className="mt-16 mb-12 text-center border-t border-gray-200 pt-12">
                  <h2 className="text-3xl font-semibold mb-4">{t('match.expanded.cta.title')}</h2>
                  <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
                    {t('match.expanded.cta.description')}
                  </p>
                  <a
                    href={getMailtoUrl()}
                    style={{ textDecoration: 'none' }}
                  >
                    <Button variant="primary">
                      <svg 
                        width="20" 
                        height="20" 
                        viewBox="0 0 24 24" 
                        fill="none" 
                        xmlns="http://www.w3.org/2000/svg"
                        style={{ marginRight: '8px' }}
                      >
                        <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M22 6L12 13L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>{t('common.cta.email')}</span>
                    </Button>
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
})

ExpandedProjectView.displayName = 'ExpandedProjectView'

export default ExpandedProjectView

