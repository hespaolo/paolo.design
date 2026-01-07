import { memo, useRef, useState, useEffect } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useI18n } from '../../i18n'
import './ProjectsSection.css'

interface Project {
  id: string
  title: string
  subtitle?: string
  image?: string
  shape?: 'rect' | 'pill' | 'circle'
  color?: 'blue' | 'purple'
  icon?: string
}

const websitesProjects: Project[] = [
  { 
    id: 'contemporary', 
    title: 'My Contemporary', 
    shape: 'rect',
    image: 'bono.webp' // Using existing image as placeholder
  },
  { 
    id: 'chess', 
    title: '3D Chess', 
    shape: 'pill',
    color: 'blue'
  },
  { 
    id: 'jewelry', 
    title: 'Jewlery Shop', 
    shape: 'circle',
    color: 'blue'
  },
  { 
    id: 'kiosk', 
    title: 'Interactive Kiosk', 
    subtitle: 'For NOBS TATTOO',
    shape: 'pill',
    color: 'blue'
  },
  { 
    id: 'camera', 
    title: '', 
    subtitle: 'For Igor Benci',
    shape: 'circle',
    color: 'blue',
    icon: 'camera'
  },
  { 
    id: 'thankyou', 
    title: 'Thank You 3D', 
    subtitle: 'For NOBS TATTOO',
    shape: 'pill',
    color: 'blue'
  },
]

const otherProjects: Project[] = [
  { 
    id: 'nobs1', 
    title: 'NOBS Tattoo', 
    subtitle: 'Thank You Page',
    shape: 'circle',
    color: 'purple'
  },
  { 
    id: 'nobs2', 
    title: 'NOBS Tattoo', 
    subtitle: 'Thank You Page',
    shape: 'circle',
    color: 'purple'
  },
  { 
    id: 'nobs3', 
    title: 'NOBS Tattoo', 
    subtitle: 'Thank You Page',
    shape: 'circle',
    color: 'purple'
  },
]

const ProjectsSection = memo(() => {
  const { t } = useI18n()
  const sectionRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start']
  })

  // Animate line drawing based on scroll
  const lineProgress = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0, 0, 1, 1])
  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0])
  const scale = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0.95, 1, 1, 0.98])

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

  return (
    <section 
      ref={sectionRef}
      id="websites-section"
      className="projects-section"
      aria-labelledby="projects-title"
    >
      <div className="projects-container">
        {/* MY WEBSITES Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="projects-header"
        >
          <h2 id="projects-title" className="projects-title">
            {t('home.projects.websites.title')}
          </h2>
          <p className="projects-subtitle">
            {t('home.projects.websites.subtitle')}
          </p>
        </motion.div>

        <motion.div 
          className="projects-content"
          style={{ opacity, scale }}
        >
          {/* SVG for animated lines */}
          <svg 
            className="projects-lines"
            viewBox="0 0 1200 600"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Lines connecting center to projects */}
            <motion.path
              d="M 600 100 Q 450 150 300 250"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              style={{
                pathLength: lineProgress,
                opacity: lineProgress
              }}
            />
            <motion.path
              d="M 600 100 Q 500 150 400 280"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              style={{
                pathLength: lineProgress,
                opacity: lineProgress
              }}
            />
            <motion.path
              d="M 600 100 L 600 300"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              style={{
                pathLength: lineProgress,
                opacity: lineProgress
              }}
            />
            <motion.path
              d="M 600 100 Q 700 150 800 280"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              style={{
                pathLength: lineProgress,
                opacity: lineProgress
              }}
            />
            <motion.path
              d="M 600 100 Q 750 150 900 250"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              style={{
                pathLength: lineProgress,
                opacity: lineProgress
              }}
            />
          </svg>

          {/* Central Gear Icon */}
          <motion.div
            className="projects-center-node"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={isVisible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 15.5C13.933 15.5 15.5 13.933 15.5 12C15.5 10.067 13.933 8.5 12 8.5C10.067 8.5 8.5 10.067 8.5 12C8.5 13.933 10.067 15.5 12 15.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M19.4 15C19.2669 15.3016 19.2272 15.6362 19.286 15.9606C19.3448 16.285 19.4995 16.5843 19.73 16.82L19.79 16.88C19.976 17.0657 20.1235 17.2863 20.2241 17.5291C20.3248 17.7719 20.3766 18.0322 20.3766 18.295C20.3766 18.5578 20.3248 18.8181 20.2241 19.0609C20.1235 19.3037 19.976 19.5243 19.79 19.71C19.6043 19.896 19.3837 20.0435 19.1409 20.1441C18.8981 20.2448 18.6378 20.2966 18.375 20.2966C18.1122 20.2966 17.8519 20.2448 17.6091 20.1441C17.3663 20.0435 17.1457 19.896 16.96 19.71L16.9 19.65C16.6643 19.4195 16.365 19.2648 16.0406 19.206C15.7162 19.1472 15.3816 19.1869 15.08 19.32C14.7842 19.4468 14.532 19.6572 14.3543 19.9255C14.1766 20.1938 14.0813 20.5082 14.08 20.83V21C14.08 21.5304 13.8693 22.0391 13.4942 22.4142C13.1191 22.7893 12.6104 23 12.08 23C11.5496 23 11.0409 22.7893 10.6658 22.4142C10.2907 22.0391 10.08 21.5304 10.08 21V20.91C10.0723 20.579 9.96512 20.258 9.77251 19.9887C9.5799 19.7194 9.31074 19.5143 9 19.4C8.69838 19.2669 8.36381 19.2272 8.03941 19.286C7.71502 19.3448 7.41568 19.4995 7.18 19.73L7.12 19.79C6.93425 19.976 6.71368 20.1235 6.47088 20.2241C6.22808 20.3248 5.96783 20.3766 5.705 20.3766C5.44217 20.3766 5.18192 20.3248 4.93912 20.2241C4.69632 20.1235 4.47575 19.976 4.29 19.79C4.10405 19.6043 3.95653 19.3837 3.85588 19.1409C3.75523 18.8981 3.70343 18.6378 3.70343 18.375C3.70343 18.1122 3.75523 17.8519 3.85588 17.6091C3.95653 17.3663 4.10405 17.1457 4.29 16.96L4.35 16.9C4.58054 16.6643 4.73519 16.365 4.794 16.0406C4.85282 15.7162 4.81312 15.3816 4.68 15.08C4.55324 14.7842 4.34276 14.532 4.07447 14.3543C3.80618 14.1766 3.49179 14.0813 3.17 14.08H3C2.46957 14.08 1.96086 13.8693 1.58579 13.4942C1.21071 13.1191 1 12.6104 1 12.08C1 11.5496 1.21071 11.0409 1.58579 10.6658C1.96086 10.2907 2.46957 10.08 3 10.08H3.09C3.42099 10.0723 3.742 9.96512 4.0113 9.77251C4.28059 9.5799 4.48572 9.31074 4.6 9C4.73312 8.69838 4.77282 8.36381 4.714 8.03941C4.65519 7.71502 4.50054 7.41568 4.27 7.18L4.21 7.12C4.02405 6.93425 3.87653 6.71368 3.77588 6.47088C3.67523 6.22808 3.62343 5.96783 3.62343 5.705C3.62343 5.44217 3.67523 5.18192 3.77588 4.93912C3.87653 4.69632 4.02405 4.47575 4.21 4.29C4.39575 4.10405 4.61632 3.95653 4.85912 3.85588C5.10192 3.75523 5.36217 3.70343 5.625 3.70343C5.88783 3.70343 6.14808 3.75523 6.39088 3.85588C6.63368 3.95653 6.85425 4.10405 7.04 4.29L7.1 4.35C7.33568 4.58054 7.63502 4.73519 7.95941 4.794C8.28381 4.85282 8.61838 4.81312 8.92 4.68H9C9.29577 4.55324 9.54802 4.34276 9.72569 4.07447C9.90337 3.80618 9.99872 3.49179 10 3.17V3C10 2.46957 10.2107 1.96086 10.5858 1.58579C10.9609 1.21071 11.4696 1 12 1C12.5304 1 13.0391 1.21071 13.4142 1.58579C13.7893 1.96086 14 2.46957 14 3V3.09C14.0013 3.41179 14.0966 3.72618 14.2743 3.99447C14.452 4.26276 14.7042 4.47324 15 4.6C15.3016 4.73312 15.6362 4.77282 15.9606 4.714C16.285 4.65519 16.5843 4.50054 16.82 4.27L16.88 4.21C17.0657 4.02405 17.2863 3.87653 17.5291 3.77588C17.7719 3.67523 18.0322 3.62343 18.295 3.62343C18.5578 3.62343 18.8181 3.67523 19.0609 3.77588C19.3037 3.87653 19.5243 4.02405 19.71 4.21C19.896 4.39575 20.0435 4.61632 20.1441 4.85912C20.2448 5.10192 20.2966 5.36217 20.2966 5.625C20.2966 5.88783 20.2448 6.14808 20.1441 6.39088C20.0435 6.63368 19.896 6.85425 19.71 7.04L19.65 7.1C19.4195 7.33568 19.2648 7.63502 19.206 7.95941C19.1472 8.28381 19.1869 8.61838 19.32 8.92V9C19.4468 9.29577 19.6572 9.54802 19.9255 9.72569C20.1938 9.90337 20.5082 9.99872 20.83 10H21C21.5304 10 22.0391 10.2107 22.4142 10.5858C22.7893 10.9609 23 11.4696 23 12C23 12.5304 22.7893 13.0391 22.4142 13.4142C22.0391 13.7893 21.5304 14 21 14H20.91C20.5882 14.0013 20.2738 14.0966 20.0055 14.2743C19.7372 14.452 19.5268 14.7042 19.4 15Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </motion.div>

          {/* Website Projects */}
          <div className="projects-websites-grid">
            {websitesProjects.map((project, index) => (
              <motion.div
                key={project.id}
                className={`project-node project-node-${project.shape} project-node-${project.color || 'blue'}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={isVisible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.5, delay: 0.3 + index * 0.1, ease: 'easeOut' }}
              >
                {project.image && (
                  <div className="project-image">
                    <img src={`/${project.image}`} alt={project.title} />
                  </div>
                )}
                {project.icon === 'camera' && (
                  <div className="project-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M23 19C23 19.5304 22.7893 20.0391 22.4142 20.4142C22.0391 20.7893 21.5304 21 21 21H3C2.46957 21 1.96086 20.7893 1.58579 20.4142C1.21071 20.0391 1 19.5304 1 19V8C1 7.46957 1.21071 6.96086 1.58579 6.58579C1.96086 6.21071 2.46957 6 3 6H7L9 4H15L17 6H21C21.5304 6 22.0391 6.21071 22.4142 6.58579C22.7893 6.96086 23 7.46957 23 8V19Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M12 17C14.2091 17 16 15.2091 16 13C16 10.7909 14.2091 9 12 9C9.79086 9 8 10.7909 8 13C8 15.2091 9.79086 17 12 17Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                )}
                {project.title && (
                  <div className="project-title">{project.title}</div>
                )}
                {project.subtitle && (
                  <div className="project-subtitle">{project.subtitle}</div>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* OTHER PROJECTS Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
          className="projects-header projects-header-other"
        >
          <h2 className="projects-title">
            {t('home.projects.other.title')}
          </h2>
          <p className="projects-subtitle">
            {t('home.projects.other.subtitle')} <strong>{t('home.projects.other.subtitle.https')}</strong>
          </p>
        </motion.div>

        <motion.div 
          className="projects-other-container"
          style={{ opacity, scale }}
        >
          {/* SVG for OTHER PROJECTS lines */}
          <svg 
            className="projects-other-lines"
            viewBox="0 0 900 200"
            preserveAspectRatio="xMidYMid meet"
          >
            <motion.path
              d="M 150 180 L 150 50"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              style={{
                pathLength: lineProgress,
                opacity: lineProgress
              }}
            />
            <motion.path
              d="M 450 180 L 450 50"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              style={{
                pathLength: lineProgress,
                opacity: lineProgress
              }}
            />
            <motion.path
              d="M 750 180 L 750 50"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              style={{
                pathLength: lineProgress,
                opacity: lineProgress
              }}
            />
          </svg>

          <div className="projects-other-grid">
            {otherProjects.map((project, index) => (
              <motion.div
                key={project.id}
                className={`project-node project-node-${project.shape} project-node-${project.color}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={isVisible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.5, delay: 0.6 + index * 0.1, ease: 'easeOut' }}
              >
                <div className="project-title">{project.title}</div>
                <div className="project-subtitle">{project.subtitle}</div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
})

ProjectsSection.displayName = 'ProjectsSection'

export default ProjectsSection

