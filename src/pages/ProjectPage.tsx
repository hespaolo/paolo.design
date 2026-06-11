import { memo, useEffect, useMemo, useRef, useState, useCallback, type ReactNode, type PointerEvent } from 'react'
import { useParams, Navigate } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring } from 'framer-motion'
import Seo from '../components/seo/Seo'
import Footer from '../components/home/Footer'
import { useI18n } from '../i18n'
import matchItemsData from '../data/matchItems.json'
import { buildSwipeItem, type MatchItemData } from '../utils/buildSwipeItem'
import { renderRichText } from '../utils/renderRichText'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { trackClick } from '../utils/analytics'
import Chip from '../components/ui/Chip'
import ProjectHero from '../components/project/ProjectHero'
import ProjectChapter from '../components/project/ProjectChapter'
import ProjectGallery from '../components/project/ProjectGallery'
import NextProjectLink from '../components/project/NextProjectLink'
import './ProjectPage.css'

const matchItems = matchItemsData as MatchItemData[]

// Case-study reading order: websites carousel order, then the bento grid.
const PROJECT_ORDER = [3, 8, 15, 13, 12, 14, 2, 4, 6, 7, 9, 10, 11]

const MAGNET_RANGE = 6

/** Halo CTA wrapper that leans up to ±6px toward a fine pointer. */
const MagneticWrap = ({ children }: { children: ReactNode }) => {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 220, damping: 18 })
  const sy = useSpring(y, { stiffness: 220, damping: 18 })
  const finePointer = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches,
    []
  )

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!finePointer || reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    const relX = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
    const relY = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
    x.set(Math.max(-1, Math.min(1, relX)) * MAGNET_RANGE)
    y.set(Math.max(-1, Math.min(1, relY)) * MAGNET_RANGE)
  }
  const onLeave = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div className="pp-btnwrap" style={{ x: sx, y: sy }} onPointerMove={onMove} onPointerLeave={onLeave}>
      <span className="halo" aria-hidden="true" />
      {children}
    </motion.div>
  )
}

const ProjectPage = memo(() => {
  const { id } = useParams<{ id: string }>()
  const { t } = useI18n()

  const item = useMemo(
    () => matchItems.find(p => p.id.toString() === id) ?? null,
    [id]
  )

  // Reset scroll on entry / id change.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  // Bail out for unknown ids or projects not surfaced on the home page.
  if (!item || !item.showInHome) {
    return <Navigate to="/home" replace />
  }

  return <ProjectPageContent key={item.id} item={item} t={t} />
})

ProjectPage.displayName = 'ProjectPage'

/** Inner component so all hooks below run with a guaranteed-present item. */
const ProjectPageContent = memo(
  ({ item, t }: { item: MatchItemData; t: (k: string) => string }) => {
    const data = useMemo(() => buildSwipeItem(item, t), [item, t])
    // Raw URLs throughout — getResponsiveImageProps encodes its srcSet itself,
    // and browsers encode spaces in plain src attributes.
    const images = item.imageUrls

    // ---- narrative chapters: the authored steps are the page ---------------
    const chapters = useMemo(() => {
      const authored = data.projectDetails?.steps
      if (authored?.length) return authored
      // Fallback for projects with no authored narrative.
      return [{ title: t('project.step.overview'), content: data.projectDetails?.description || data.subtitle || '' }]
    }, [data, t])

    // Hero consumes images[0]; chapters draw from the rest, one each while
    // supply lasts. flip alternates only among chapters that have media.
    const chapterMedia = useMemo(() => {
      const pool = images.slice(1)
      let mediaCount = 0
      return chapters.map((_, i) =>
        pool[i] ? { src: pool[i], lightboxIndex: i + 1, flip: mediaCount++ % 2 === 1 } : null
      )
    }, [chapters, images])

    const nextId = useMemo(() => {
      const i = PROJECT_ORDER.indexOf(item.id)
      return i === -1 ? null : PROJECT_ORDER[(i + 1) % PROJECT_ORDER.length]
    }, [item.id])

    const [lightbox, setLightbox] = useState<number | null>(null)
    const lightboxRef = useRef<HTMLDivElement>(null)
    // Keep Tab inside the lightbox; restores focus to the trigger on close.
    useFocusTrap(lightboxRef, lightbox !== null)

    // ---- reading progress (spring-smoothed) -------------------------------
    const reduce = useReducedMotion()
    const { scrollYProgress } = useScroll()
    const progressSpring = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })

    // ---- scroll reveal (vanilla IO, site-wide pattern) --------------------
    useEffect(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const revealEls = Array.from(document.querySelectorAll<HTMLElement>('.project-page .reveal'))
      let revealIO: IntersectionObserver | null = null
      if (reduceMotion || !('IntersectionObserver' in window)) {
        revealEls.forEach(el => el.classList.add('in'))
      } else {
        revealIO = new IntersectionObserver(
          ents => ents.forEach(en => {
            if (en.isIntersecting) {
              en.target.classList.add('in')
              revealIO?.unobserve(en.target)
            }
          }),
          { threshold: 0.14, rootMargin: '0px 0px -8% 0px' }
        )
        revealEls.forEach(el => revealIO!.observe(el))
      }
      return () => revealIO?.disconnect()
    }, [item.id])

    // ---- lightbox over the FULL image set ---------------------------------
    const closeLightbox = useCallback(() => setLightbox(null), [])
    const stepLightbox = useCallback(
      (delta: number) =>
        setLightbox(prev =>
          prev === null ? prev : (prev + delta + images.length) % images.length
        ),
      [images.length]
    )
    useEffect(() => {
      if (lightbox === null) return
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') closeLightbox()
        if (e.key === 'ArrowLeft') stepLightbox(-1)
        if (e.key === 'ArrowRight') stepLightbox(1)
      }
      document.body.style.overflow = 'hidden'
      document.addEventListener('keydown', onKey)
      return () => {
        document.body.style.overflow = ''
        document.removeEventListener('keydown', onKey)
      }
    }, [lightbox, closeLightbox, stepLightbox])

    const handleCtaClick = useCallback(() => {
      trackClick('project-page-cta', {
        source: 'project-page',
        project_id: item.id,
        project_name: data.title,
        destination: data.companyLink,
      })
    }, [item.id, data.title, data.companyLink])

    const Cta = ({ size }: { size?: 'lg' }) => (
      <MagneticWrap>
        <a
          className={`btn${size === 'lg' ? ' lg' : ''}`}
          href={data.companyLink}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleCtaClick}
          aria-label={`${t('project.cta')}: ${data.company}`}
        >
          {data.company}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 17 17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </a>
      </MagneticWrap>
    )

    const { description, role, technologies, achievements } = data.projectDetails ?? {}

    return (
      <div className="project-page">
        <Seo
          routeKey="project"
          titleOverride={`${data.title} — PAOLO.DESIGN`}
          descriptionOverride={data.subtitle}
        />

        <motion.div
          className="pp-progress"
          aria-hidden="true"
          style={{ scaleX: reduce ? scrollYProgress : progressSpring }}
        />

        <ProjectHero
          title={data.title}
          subtitle={data.subtitle}
          role={role}
          year={item.year}
          category={item.category}
          image={images[0]}
          onOpenImage={() => setLightbox(0)}
          cta={<Cta size="lg" />}
          t={t}
        />

        {/* ---- INTRO STATEMENT ---- */}
        {description && (
          <section className="pp-intro">
            <p className="reveal">{renderRichText(description)}</p>
          </section>
        )}

        {/* ---- NARRATIVE CHAPTERS ---- */}
        <div className="pp-chapters">
          {chapters.map((chapter, i) => (
            <ProjectChapter
              key={i}
              index={i}
              title={chapter.title}
              content={chapter.content}
              image={chapterMedia[i]?.src}
              flip={chapterMedia[i]?.flip}
              caption={`${String(i + 1).padStart(2, '0')} · ${data.title}`}
              onOpenImage={
                chapterMedia[i] ? () => setLightbox(chapterMedia[i]!.lightboxIndex) : undefined
              }
            />
          ))}
        </div>

        {/* ---- APPROACH & CRAFT ---- */}
        {(role || (technologies && technologies.length > 0)) && (
          <section className="pp-craft reveal">
            <h2>{t('project.step.role')}</h2>
            {role && <p>{renderRichText(role)}</p>}
            {technologies && technologies.length > 0 && (
              <div className="l3-chips" aria-label={t('match.expanded.section.technologies')}>
                {technologies.map((c, n) => <Chip key={n} variant="tech" className="l3-chip">{c}</Chip>)}
              </div>
            )}
          </section>
        )}

        {/* ---- OUTCOME ---- */}
        {achievements && achievements.length > 0 && (
          <section className="pp-outcome reveal">
            <h2>{t('project.step.outcome')}</h2>
            <ul className={`l3-list${achievements.length >= 4 ? ' is-cols' : ''}`}>
              {achievements.map((li, n) => <li key={n}>{renderRichText(li)}</li>)}
            </ul>
          </section>
        )}

        {/* ---- CTA BAND ---- */}
        <section className="pp-ctaband">
          <p>{t('match.expanded.cta.title')}</p>
          <Cta size="lg" />
        </section>

        {/* ---- GALLERY — the full set, scroll-snap strip ---- */}
        {images.length > 1 && (
          <ProjectGallery
            images={images}
            projectTitle={data.title}
            onSelect={setLightbox}
            t={t}
          />
        )}

        {/* ---- NEXT PROJECT ---- */}
        {nextId !== null && (
          <NextProjectLink
            nextId={nextId}
            title={t(`match.items.${nextId}.title`)}
            label={t('project.next')}
          />
        )}

        {/* ---- LIGHTBOX ---- */}
        <AnimatePresence>
          {lightbox !== null && images[lightbox] && (
            <motion.div
              ref={lightboxRef}
              className="pp-lightbox"
              role="dialog"
              aria-modal="true"
              aria-label={t('project.lightbox_label')}
              onClick={closeLightbox}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <button className="lb-btn lb-x" aria-label="Close" onClick={closeLightbox}>&times;</button>
              {images.length > 1 && (
                <>
                  <button className="lb-btn lb-nav lb-prev" aria-label="Previous" onClick={e => { e.stopPropagation(); stepLightbox(-1) }}>
                    <svg width="20" height="20" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 3 5 9l6 6" /></svg>
                  </button>
                  <button className="lb-btn lb-nav lb-next" aria-label="Next" onClick={e => { e.stopPropagation(); stepLightbox(1) }}>
                    <svg width="20" height="20" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M7 3l6 6-6 6" /></svg>
                  </button>
                </>
              )}
              <motion.img
                src={images[lightbox]}
                alt=""
                onClick={e => e.stopPropagation()}
                initial={{ scale: 0.97 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.97 }}
                transition={{ duration: 0.25 }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <Footer />
      </div>
    )
  }
)

ProjectPageContent.displayName = 'ProjectPageContent'

export default ProjectPage
