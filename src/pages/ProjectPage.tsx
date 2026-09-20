import { memo, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { useParams, Navigate, useNavigationType } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'framer-motion'
import Seo from '../components/seo/Seo'
import LangLink from '../components/common/LangLink'
import Footer from '../components/home/Footer'
import { useI18n } from '../i18n'
import matchItemsData from '../data/matchItems.json'
import { buildSwipeItem, type MatchItemData } from '../utils/buildSwipeItem'
import { renderRichText } from '../utils/renderRichText'
import { getMailtoUrl } from '../config/contact'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { trackClick } from '../utils/analytics'
import Chip from '../components/ui/Chip'
import ProjectHero from '../components/project/ProjectHero'
import ProjectChapter from '../components/project/ProjectChapter'
import ProjectGallery from '../components/project/ProjectGallery'
import FloatingActionBar from '../components/common/FloatingActionBar'
import SiteChoicePopover from '../components/project/SiteChoicePopover'
import { getProjectSiteLinks } from '../config/projectSiteLinks'
import { projectOgImage } from '../utils/seo'
import type { FloatingAction } from '../components/common/FloatingActionBar'
import { ExternalArrowIcon, MailIcon } from '../components/ui/icons'
import Eyebrow from '../components/ui/Eyebrow'
import './ProjectPage.css'

const matchItems = matchItemsData as MatchItemData[]

/** The three packages, echoed under every case study. */
const SERVICE_TIERS = [0, 1, 2] as const

// Case-study reading order: websites carousel order, then the bento grid.

const ProjectPage = memo(() => {
  const { id } = useParams<{ id: string }>()
  const { t } = useI18n()

  const item = useMemo(() => matchItems.find(p => p.id.toString() === id) ?? null, [id])

  // Reset scroll on entry / id change — but not on browser back/forward,
  // where ScrollMemory (App.tsx) restores the saved position instead.
  const navType = useNavigationType()
  useEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [id, navType])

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
      return [
        {
          title: t('project.step.overview'),
          content: data.projectDetails?.description || data.subtitle || '',
        },
      ]
    }, [data, t])

    // Hero consumes images[0]; chapters draw from the rest, one each while
    // supply lasts. flip alternates only among chapters that have media.
    const chapterMedia = useMemo(() => {
      const pool = images.slice(1)
      let mediaCount = 0
      return chapters.map((_, i) =>
        pool[i] ? { src: pool[i], lightboxIndex: i + 1, flip: mediaCount++ % 2 === 1 } : null,
      )
    }, [chapters, images])

    // What each image shows, as far as the page knows: the cover is the project,
    // image n illustrates chapter n-1 (the pairing chapterMedia uses), anything
    // past the chapters is numbered. These are the case study's own pictures, so
    // an empty alt, as they all had, left image search nothing to index.
    const imageAlts = useMemo(
      () =>
        images.map((_, i) => {
          if (i === 0) return data.title
          const chapter = chapters[i - 1]
          return chapter
            ? `${data.title}, ${chapter.title}`
            : `${data.title} ${String(i + 1).padStart(2, '0')}`
        }),
      [images, chapters, data.title],
    )

    // The alternatives this case study shipped, when it shipped more than one.
    const siteLinks = useMemo(() => getProjectSiteLinks(item.id), [item.id])
    const [siteChoiceOpen, setSiteChoiceOpen] = useState(false)
    const siteChoiceOrigin = useRef<{ x: number; y: number } | null>(null)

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
          ents =>
            ents.forEach(en => {
              if (en.isIntersecting) {
                en.target.classList.add('in')
                revealIO?.unobserve(en.target)
              }
            }),
          { threshold: 0.14, rootMargin: '0px 0px -8% 0px' },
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
          prev === null ? prev : (prev + delta + images.length) % images.length,
        ),
      [images.length],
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

    const handleContactClick = useCallback(() => {
      trackClick('project-page-contact', {
        source: 'project-page-dock',
        project_id: item.id,
        project_name: data.title,
      })
    }, [item.id, data.title])

    const handleCtaClick = useCallback(() => {
      trackClick('project-page-cta', {
        source: 'project-page',
        project_id: item.id,
        project_name: data.title,
        destination: data.companyLink,
      })
    }, [item.id, data.title, data.companyLink])

    /* The live-site action only exists for projects that shipped one, so the
       tray genuinely goes from two buttons to one and back — that transition is
       the reason FloatingActionBar animates its own width. */
    const actionBarItems = useMemo<FloatingAction[]>(() => {
      const items: FloatingAction[] = []
      if (data.companyLink) {
        // A case study with more than one live delivery cannot have one button
        // that silently picks a favourite: there the button opens the chooser.
        items.push(
          siteLinks
            ? {
                id: 'open-site',
                label: t('project.cta.open_site'),
                ariaLabel: t('project.site_choice.title'),
                onClick: event => {
                  handleCtaClick()
                  siteChoiceOrigin.current = { x: event.clientX, y: event.clientY }
                  setSiteChoiceOpen(open => !open)
                },
                icon: <ExternalArrowIcon />,
              }
            : {
                id: 'open-site',
                label: t('project.cta.open_site'),
                ariaLabel: `${t('project.cta.open_site')}: ${data.company}`,
                href: data.companyLink,
                external: true,
                onClick: handleCtaClick,
                icon: <ExternalArrowIcon />,
              },
        )
      }
      items.push({
        id: 'contact',
        label: t('project.cta.contact'),
        tone: 'primary',
        href: getMailtoUrl(),
        onClick: handleContactClick,
        icon: <MailIcon />,
      })
      return items
    }, [data.companyLink, data.company, siteLinks, t, handleCtaClick, handleContactClick])

    const { description, role, duration, technologies, achievements } = data.projectDetails ?? {}

    // Authored in the project's "## Meta description"; t() hands back the key
    // itself when a project has none, and then the subtitle stands in.
    const metaKey = `match.items.${item.id}.metaDescription`
    const metaDescription = t(metaKey) === metaKey ? data.subtitle : t(metaKey)

    return (
      <div className="project-page">
        <Seo
          routeKey="project"
          /* "NANA | PAOLO.DESIGN" said neither what the page is nor whose it
             is: the name people search for is Paolo Frassato. */
          titleOverride={t('seo.project.title_named').replace('{name}', data.title)}
          descriptionOverride={metaDescription}
          workName={data.title}
          image={projectOgImage(item.id)}
          /* Without this every case study claimed /:lang/project as its
             canonical — one URL, which does not exist, for eighteen pages. */
          pathOverride={`project/${item.id}`}
          work={{
            dateCreated: String(item.year),
            // The sites have no category in their frontmatter; the home section says what they are.
            genre: item.category ?? (item.homeSection === 'websites' ? 'Website' : undefined),
            keywords: technologies,
          }}
        />

        <motion.div
          className="pp-progress"
          aria-hidden="true"
          style={{ scaleX: reduce ? scrollYProgress : progressSpring }}
        />

        <ProjectHero
          title={data.title}
          subtitle={data.subtitle}
          year={item.year}
          category={item.category}
          context={item.id === 1 ? undefined : item.context}
          client={item.client}
          teamSize={item.id === 1 ? undefined : item.teamSize}
          duration={duration}
          image={images[0]}
          onOpenImage={() => setLightbox(0)}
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
              imageAlt={chapterMedia[i] ? imageAlts[chapterMedia[i]!.lightboxIndex] : undefined}
              flip={chapterMedia[i]?.flip}
              caption={`${String(i + 1).padStart(2, '0')} · ${data.title}`}
              onOpenImage={
                chapterMedia[i] ? () => setLightbox(chapterMedia[i]!.lightboxIndex) : undefined
              }
              link={'link' in chapter ? chapter.link : undefined}
              linkLabel={'linkLabel' in chapter ? chapter.linkLabel : undefined}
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
                {technologies.map((c, n) => (
                  <Chip key={n} variant="tech" className="l3-chip">
                    {c}
                  </Chip>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ---- OUTCOME ---- */}
        {achievements && achievements.length > 0 && (
          <section className="pp-outcome reveal">
            <h2>{t('project.step.outcome')}</h2>
            <ul className={`l3-list${achievements.length >= 4 ? ' is-cols' : ''}`}>
              {achievements.map((li, n) => (
                <li key={n}>{renderRichText(li)}</li>
              ))}
            </ul>
          </section>
        )}

        {/* ---- GALLERY — the full set, scroll-snap strip ---- */}
        {images.length > 1 && (
          <ProjectGallery
            images={images}
            alts={imageAlts}
            projectTitle={data.title}
            onSelect={setLightbox}
            t={t}
          />
        )}

        {/* ---- SERVICES CTA ---- */}
        {/* Deliberately not a third action in the FloatingActionBar: the fixed tray
            already carries two, and a third wraps on mobile. */}
        <section className="pp-services-cta">
          <div className="pp-cta-card">
            {/* Same accent the services page uses on the recommended tier, so
                the two surfaces read as one offer. Breathes instead of sitting
                still — it is the last thing on the page and has to be noticed. */}
            <span className="pp-cta-halo" aria-hidden="true" />
            <div className="pp-cta-content">
              <p className="pp-cta-title">{t('project.services_cta')}</p>
              <ul className="pp-cta-prices">
                {SERVICE_TIERS.map(i => (
                  <li key={i}>
                    <Eyebrow as="span" variant="quiet" className="pp-cta-tier">
                      {t(`home.services.${i}.name`)}
                    </Eyebrow>
                    <span className="pp-cta-price">{t(`home.services.${i}.price`)}</span>
                  </li>
                ))}
              </ul>
              <LangLink to="/services" className="pp-cta-link">
                {t('project.services_cta_link')} →
              </LangLink>
            </div>
          </div>
        </section>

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
              <button className="lb-btn lb-x" aria-label="Close" onClick={closeLightbox}>
                &times;
              </button>
              {images.length > 1 && (
                <>
                  <button
                    className="lb-btn lb-nav lb-prev"
                    aria-label="Previous"
                    onClick={e => {
                      e.stopPropagation()
                      stepLightbox(-1)
                    }}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 18 18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <path d="M11 3 5 9l6 6" />
                    </svg>
                  </button>
                  <button
                    className="lb-btn lb-nav lb-next"
                    aria-label="Next"
                    onClick={e => {
                      e.stopPropagation()
                      stepLightbox(1)
                    }}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 18 18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <path d="M7 3l6 6-6 6" />
                    </svg>
                  </button>
                </>
              )}
              <motion.img
                src={images[lightbox]}
                alt={imageAlts[lightbox]}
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

        {/* ---- PERSISTENT ACTION BAR — the page's only CTA surface ---- */}
        {siteChoiceOpen && siteLinks && (
          <SiteChoicePopover
            links={siteLinks}
            origin={siteChoiceOrigin.current}
            projectId={item.id}
            onClose={() => setSiteChoiceOpen(false)}
          />
        )}

        <FloatingActionBar
          actions={actionBarItems}
          hidden={lightbox !== null}
          className="pp-fab"
          ariaLabel={t('project.cta.contact')}
        />
      </div>
    )
  },
)

ProjectPageContent.displayName = 'ProjectPageContent'

export default ProjectPage
