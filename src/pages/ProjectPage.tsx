import { memo, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { useParams, Navigate } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import Footer from '../components/home/Footer'
import LangLink from '../components/common/LangLink'
import { useI18n } from '../i18n'
import matchItemsData from '../data/matchItems.json'
import { buildSwipeItem, type MatchItemData } from '../utils/buildSwipeItem'
import { trackClick } from '../utils/analytics'
import Eyebrow from '../components/ui/Eyebrow'
import Chip from '../components/ui/Chip'
import './ProjectPage.css'

const matchItems = matchItemsData as MatchItemData[]

// Encode only the filename part so paths with spaces resolve (mirrors ProjectsSection).
const encodeImageUrl = (url: string) => {
  const parts = url.split('/')
  const filename = parts.pop() || ''
  return [...parts, encodeURIComponent(filename)].join('/')
}

interface ScrollyStep {
  num: string
  heading: string
  body: string
  chips?: string[]
  list?: string[]
}

type Frame =
  | { kind: 'img'; src: string; crop: boolean; cap: string }
  | { kind: 'tint'; big: string }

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

  return <ProjectPageContent item={item} t={t} />
})

ProjectPage.displayName = 'ProjectPage'

/** Inner component so all hooks below run with a guaranteed-present item. */
const ProjectPageContent = memo(
  ({ item, t }: { item: MatchItemData; t: (k: string) => string }) => {
    const data = useMemo(() => buildSwipeItem(item, t), [item, t])
    const images = useMemo(() => item.imageUrls.map(encodeImageUrl), [item.imageUrls])

    // ---- 3 scrolly steps, derived from existing i18n (skip empties) -------
    const steps = useMemo<ScrollyStep[]>(() => {
      const out: ScrollyStep[] = []
      const { description, role, technologies, achievements } = data.projectDetails ?? {}
      if (description) {
        out.push({ num: '01', heading: t('project.step.overview'), body: description })
      }
      if (role || (technologies && technologies.length)) {
        out.push({
          num: String(out.length + 1).padStart(2, '0'),
          heading: t('project.step.role'),
          body: role || '',
          chips: technologies && technologies.length ? technologies : undefined,
        })
      }
      if (achievements && achievements.length) {
        out.push({
          num: String(out.length + 1).padStart(2, '0'),
          heading: t('project.step.outcome'),
          body: '',
          list: achievements,
        })
      }
      // Always guarantee at least one step so the layout never collapses.
      if (!out.length) {
        out.push({ num: '01', heading: t('project.step.overview'), body: data.subtitle ?? '' })
      }
      return out
    }, [data, t])

    // ---- one media frame per step ----------------------------------------
    const frames = useMemo<Frame[]>(
      () =>
        steps.map((step, i) => {
          const hasOwnImage = i < images.length
          if (hasOwnImage) {
            return { kind: 'img', src: images[i], crop: false, cap: `${step.num} · ${data.title}` }
          }
          // No dedicated image: last step becomes the gradient "verdict" frame;
          // intermediate steps reuse the final image as a tighter crop.
          if (i === steps.length - 1 || images.length === 0) {
            return { kind: 'tint', big: data.title }
          }
          return { kind: 'img', src: images[images.length - 1], crop: true, cap: `${step.num} · ${data.title}` }
        }),
      [steps, images, data.title]
    )

    // Gallery = images not consumed as dedicated frames.
    const galleryImages = useMemo(() => images.slice(steps.length), [images, steps.length])

    const [activeStep, setActiveStep] = useState(0)
    const [lightbox, setLightbox] = useState<number | null>(null)
    const scrollyRef = useRef<HTMLDivElement>(null)
    const progressRef = useRef<HTMLSpanElement>(null)

    // ---- scrollytelling + reveal + progress (vanilla IO, no deps) --------
    useEffect(() => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      // reveal
      const revealEls = Array.from(document.querySelectorAll<HTMLElement>('.project-page .reveal'))
      let revealIO: IntersectionObserver | null = null
      if (reduce || !('IntersectionObserver' in window)) {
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

      // scrolly step activation
      let stepIO: IntersectionObserver | null = null
      const stepEls = scrollyRef.current
        ? Array.from(scrollyRef.current.querySelectorAll<HTMLElement>('[data-step]'))
        : []
      if ('IntersectionObserver' in window && stepEls.length) {
        stepIO = new IntersectionObserver(
          ents => ents.forEach(en => {
            if (en.isIntersecting) {
              const idx = Number(en.target.getAttribute('data-step'))
              if (!Number.isNaN(idx)) setActiveStep(idx)
            }
          }),
          { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
        )
        stepEls.forEach(el => stepIO!.observe(el))
      }

      // reading progress
      const tick = () => {
        const h = document.documentElement
        const max = h.scrollHeight - h.clientHeight || 1
        const p = Math.min(1, Math.max(0, h.scrollTop / max))
        if (progressRef.current) progressRef.current.style.width = `${(p * 100).toFixed(2)}%`
      }
      document.addEventListener('scroll', tick, { passive: true })
      window.addEventListener('resize', tick)
      tick()

      return () => {
        revealIO?.disconnect()
        stepIO?.disconnect()
        document.removeEventListener('scroll', tick)
        window.removeEventListener('resize', tick)
      }
    }, [item.id])

    // ---- lightbox keyboard nav ------------------------------------------
    const closeLightbox = useCallback(() => setLightbox(null), [])
    const stepLightbox = useCallback(
      (delta: number) =>
        setLightbox(prev =>
          prev === null ? prev : (prev + delta + galleryImages.length) % galleryImages.length
        ),
      [galleryImages.length]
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
      <div className="pp-btnwrap">
        <span className="halo" aria-hidden="true" />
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
      </div>
    )

    return (
      <div className="project-page">
        <Seo
          routeKey="project"
          titleOverride={`${data.title} — PAOLO.DESIGN`}
          descriptionOverride={data.subtitle}
        />

        <div className="pp-progress" aria-hidden="true"><span ref={progressRef} /></div>

        {/* ---- HERO ---- */}
        <header className="l3-hero">
          <LangLink to="/home" className="pp-back reveal">
            ← {t('project.back')}
          </LangLink>
          <div className="glow" aria-hidden="true" />
          <h1 className="reveal" data-d="1">{data.title}</h1>
          <p className="pp-lede reveal" data-d="2">{data.subtitle}</p>
          <div className="l3-metarow reveal" data-d="3">
            {data.projectDetails?.role && (
              <div>
                <Eyebrow variant="meta" className="pp-meta-k">{t('match.expanded.section.role')}</Eyebrow>
                <p className="pp-meta-v">{data.projectDetails.role}</p>
              </div>
            )}
            <div>
              <Eyebrow variant="meta" className="pp-meta-k">{t('project.meta.year')}</Eyebrow>
              <p className="pp-meta-v">{item.year}</p>
            </div>
            {item.category && (
              <div>
                <Eyebrow variant="meta" className="pp-meta-k">{t('project.meta.category')}</Eyebrow>
                <p className="pp-meta-v">{item.category}</p>
              </div>
            )}
          </div>
          <div className="l3-hero-cta reveal" data-d="3"><Cta size="lg" /></div>
        </header>

        {/* ---- SCROLLYTELLING ---- */}
        <section className="l3-scrolly" ref={scrollyRef} aria-label={data.title}>
          <div className="l3-steps">
            {steps.map((step, i) => (
              <div key={step.num} data-step={i} className={i === activeStep ? 'on' : undefined}>
                <div className="num">{step.num}</div>
                <h3>{step.heading}</h3>
                {step.body && <p>{step.body}</p>}
                {step.list && (
                  <ul className="l3-list">
                    {step.list.map((li, n) => <li key={n}>{li}</li>)}
                  </ul>
                )}
                {step.chips && (
                  <div className="l3-chips" aria-label={t('match.expanded.section.technologies')}>
                    {step.chips.map((c, n) => <Chip key={n} variant="tech" className="l3-chip">{c}</Chip>)}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="l3-media" aria-hidden="true">
            {frames.map((frame, i) => (
              <div key={i} className={`l3-frame${frame.kind === 'tint' ? ' tint' : ''}${i === activeStep ? ' on' : ''}`}>
                {frame.kind === 'img' ? (
                  <>
                    <img
                      src={frame.src}
                      alt=""
                      style={frame.crop ? { objectPosition: 'center 75%', transform: 'scale(1.6)' } : undefined}
                    />
                    <span className="cap">{frame.cap}</span>
                  </>
                ) : (
                  <span className="big">{frame.big}</span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ---- CTA BAND ---- */}
        <section className="l3-ctaband">
          <p>{t('match.expanded.cta.title')}</p>
          <Cta size="lg" />
        </section>

        {/* ---- GALLERY — one row, full-bleed; auto-marquee when > 4 images ---- */}
        {galleryImages.length > 0 && (() => {
          const isMarquee = galleryImages.length > 4
          // Duplicate the set so the infinite scroll loops seamlessly.
          const shots = isMarquee ? [...galleryImages, ...galleryImages] : galleryImages
          return (
            <section className="l3-gallery">
              <h2 className="reveal">{t('match.expanded.section.gallery')}</h2>
              <div className={`l3-gallery-row${isMarquee ? ' is-marquee' : ''}`}>
                <div
                  className="l3-gallery-track"
                  style={isMarquee ? { animationDuration: `${galleryImages.length * 6}s` } : undefined}
                >
                  {shots.map((src, i) => {
                    const idx = i % galleryImages.length
                    const dup = i >= galleryImages.length
                    return (
                      <button
                        key={i}
                        type="button"
                        className="pp-shot"
                        onClick={() => setLightbox(idx)}
                        aria-label={`${data.title} — ${idx + 1}`}
                        aria-hidden={dup || undefined}
                        tabIndex={dup ? -1 : undefined}
                      >
                        <span className="tag">{String(idx + 1).padStart(2, '0')}</span>
                        <img src={src} alt="" loading="lazy" />
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>
          )
        })()}

        {/* ---- LIGHTBOX ---- */}
        {lightbox !== null && galleryImages[lightbox] && (
          <div className="pp-lightbox" role="dialog" aria-modal="true" onClick={closeLightbox}>
            <button className="lb-btn lb-x" aria-label="Close" onClick={closeLightbox}>&times;</button>
            {galleryImages.length > 1 && (
              <>
                <button className="lb-btn lb-nav lb-prev" aria-label="Previous" onClick={e => { e.stopPropagation(); stepLightbox(-1) }}>
                  <svg width="20" height="20" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 3 5 9l6 6" /></svg>
                </button>
                <button className="lb-btn lb-nav lb-next" aria-label="Next" onClick={e => { e.stopPropagation(); stepLightbox(1) }}>
                  <svg width="20" height="20" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M7 3l6 6-6 6" /></svg>
                </button>
              </>
            )}
            <img src={galleryImages[lightbox]} alt="" onClick={e => e.stopPropagation()} />
          </div>
        )}

        <Footer />
      </div>
    )
  }
)

ProjectPageContent.displayName = 'ProjectPageContent'

export default ProjectPage
