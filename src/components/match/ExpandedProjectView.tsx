import { memo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { type SwipeItem } from './SwipeTinder'

interface ExpandedProjectViewProps {
  project: SwipeItem | null
  onClose: () => void
}

const ExpandedProjectView = memo(({ project, onClose }: ExpandedProjectViewProps) => {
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
            initial={{ scale: 0.9, opacity: 0, y: 50 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 50 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-50 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-h-full bg-white">
              {/* Close button */}
              <button
                onClick={onClose}
                className="fixed top-6 right-6 z-[60] bg-white/90 hover:bg-white text-gray-900 rounded-full p-3 shadow-lg border border-gray-200 transition-all hover:scale-110 active:scale-95"
                aria-label="Close"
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
                <div className="relative w-full h-[60vh] min-h-[400px] overflow-hidden">
                  <img
                    src={images[0]}
                    alt={project.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                  
                  {/* Project title overlay */}
                  <div className="absolute bottom-0 left-0 right-0 p-8 text-white">
                    <h1 className="text-4xl md:text-5xl font-bold mb-2 drop-shadow-lg">{project.title}</h1>
                    {(project.year || project.company) && (
                      <div className="text-lg opacity-90 flex items-center gap-3">
                        {project.year && <span>{project.year}</span>}
                        {project.company && (
                          project.companyLink ? (
                            <a 
                              href={project.companyLink} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="underline hover:opacity-100 transition-opacity"
                            >
                              {project.company}
                            </a>
                          ) : (
                            <span>{project.company}</span>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Content section */}
              <div className="max-w-4xl mx-auto px-6 py-12">
                {/* Project details */}
                {project.projectDetails && (
                  <div className="space-y-8">
                    {/* Description */}
                    {project.projectDetails.description && (
                      <div>
                        <h2 className="text-2xl font-semibold mb-4">About</h2>
                        <p className="text-gray-700 leading-relaxed text-lg">
                          {project.projectDetails.description}
                        </p>
                      </div>
                    )}

                    {/* Role */}
                    {project.projectDetails.role && (
                      <div>
                        <h2 className="text-2xl font-semibold mb-4 text-black">My Role</h2>
                        <p className="text-gray-700 leading-relaxed">
                          {project.projectDetails.role}
                        </p>
                      </div>
                    )}

                    {/* Technologies */}
                    {project.projectDetails.technologies && project.projectDetails.technologies.length > 0 && (
                      <div>
                        <h2 className="text-2xl font-semibold mb-4">Technologies</h2>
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
                      </div>
                    )}

                    {/* Achievements */}
                    {project.projectDetails.achievements && project.projectDetails.achievements.length > 0 && (
                      <div>
                        <h2 className="text-2xl font-semibold mb-4">Key Achievements</h2>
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
                      </div>
                    )}

                    {/* Additional images */}
                    {images.length > 1 && (
                      <div>
                        <h2 className="text-2xl font-semibold mb-4">Gallery</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {images.slice(1).map((imageUrl, index) => (
                            <motion.img
                              key={index}
                              src={imageUrl}
                              alt={`${project.title} - Image ${index + 2}`}
                              className="w-full h-auto rounded-lg shadow-md object-cover"
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.1 }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* CTA Section */}
                <div className="mt-16 mb-12 text-center border-t border-gray-200 pt-12">
                  <h2 className="text-3xl font-semibold mb-4">Interested in this project?</h2>
                  <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
                    Let's discuss how we can work together or if you'd like to know more about this project.
                  </p>
                  <a
                    href="mailto:hello@paolodesign.com?subject=Inquiry about project"
                    className="inline-block px-8 py-4 bg-black text-white rounded-full font-semibold text-lg hover:bg-gray-800 transition-colors shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95 transition-all"
                  >
                    Send me an email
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

