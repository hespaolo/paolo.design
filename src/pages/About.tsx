import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigationType } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import Footer from '../components/home/Footer'
import ButtonLink from '../components/common/ButtonLink'
import { useI18n } from '../i18n'
import { renderRichText } from '../utils/renderRichText'
import { getMailtoUrl } from '../config/contact'
import { SITE_ORIGIN } from '../utils/seo'
import Eyebrow from '../components/ui/Eyebrow'
import { getResponsiveImageProps } from '../utils/imageVariants'
import './About.css'

/** Moments in the order they happened. The years are the structure: this is a
 *  path, so the reader needs the sequence, not decorative numbering. */
const MOMENTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const

/** Employer sites, by moment. Not in i18n: a URL is not copy, and keeping it out
 *  of the language files stops the same link from drifting across three of them. */
const MOMENT_LINKS: Partial<Record<number, string>> = {
  1: 'https://www.dierresoftware.com/it',
  2: 'https://neosyn.it',
  3: 'https://www.corley.it',
}

/** The last card is the present one and is styled as the arrival, not as history. */
const CURRENT = MOMENTS[MOMENTS.length - 1]

/** The four photos under the outro, in the order the paragraph names them.
 *  The first two live in the band above the text, the last two in the band
 *  below it; everything else about their placement is CSS. */
const HOBBIES = [
  { key: 'aquarium', src: '/about/hobby-aquarium.webp', ratio: '1600 / 1156' },
  { key: 'rubik', src: '/about/hobby-rubik.webp', ratio: '1 / 1' },
  { key: 'finals', src: '/about/hobby-the-finals.webp', ratio: '16 / 9' },
  { key: 'overwatch', src: '/about/hobby-overwatch.webp', ratio: '16 / 9' },
].map(hobby => ({ ...hobby, altKey: `about.hobbies.${hobby.key}.alt` }))

type Hobby = (typeof HOBBIES)[number]

/** A photo never wider than a third of the viewport, so the narrow candidates
 *  are the ones the browser picks. */
const HOBBY_SIZES = '(max-width: 899px) 45vw, 260px'

function HobbyPhoto({ hobby, alt }: { hobby: Hobby; alt: string }) {
  return (
    <figure className="about-hobby" data-hobby={hobby.key} style={{ aspectRatio: hobby.ratio }}>
      <img
        {...getResponsiveImageProps(hobby.src, { sizes: HOBBY_SIZES })}
        alt={alt}
        loading="lazy"
        decoding="async"
      />
    </figure>
  )
}

const About = memo(() => {
  const { t, lang } = useI18n()
  const railRef = useRef<HTMLOListElement>(null)
  const cardRefs = useRef<Array<HTMLLIElement | null>>([])
  const [active, setActive] = useState(0)

  // Top on entry, but not on browser back/forward, where ScrollMemory
  // (App.tsx) restores the saved position instead.
  const navType = useNavigationType()
  useLayoutEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [navType])

  // Which card the rail has settled on, read from the scroll itself rather than
  // from a click: the rail is dragged far more often than its dots are tapped.
  useEffect(() => {
    const root = railRef.current
    if (!root) return

    const observer = new IntersectionObserver(
      entries => {
        const best = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!best) return
        const index = cardRefs.current.findIndex(card => card === best.target)
        if (index >= 0) setActive(index)
      },
      { root, threshold: [0.55, 0.8] },
    )

    cardRefs.current.forEach(card => card && observer.observe(card))
    return () => observer.disconnect()
  }, [])

  const goTo = useCallback((index: number) => {
    cardRefs.current[index]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    })
  }, [])

  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      mainEntity: { '@id': `${SITE_ORIGIN}/#paolo` },
      url: `${SITE_ORIGIN}/${lang}/about`,
    }),
    [lang],
  )

  return (
    <div className="about-page">
      <Seo routeKey="about" extraJsonLd={jsonLd} />

      {/* A div, not a second <main>: the app shell already provides the one main landmark. */}
      <div className="about-inner">
        <header className="about-hero">
          <h1 className="about-title">
            {t('about.hero.title')
              .split('\n')
              .map(line => (
                <span key={line} className="about-title-line">
                  {line}
                </span>
              ))}
          </h1>
          <p className="about-lead">{t('about.hero.lead')}</p>
        </header>

        <div className="about-prose">
          <p>{renderRichText(t('about.intro.0'))}</p>
          <p>{renderRichText(t('about.intro.1'))}</p>
        </div>

        {/* The intro ends on "I design interfaces and build them". This names the
            job that describes, because the role is new enough that most people
            have not met it. Written as a question with the answer directly under
            it: that shape is what search engines lift into a snippet and what
            assistants quote. */}
        <section className="about-define" aria-labelledby="about-define-title">
          <h2 className="about-define-title" id="about-define-title">
            {t('about.design_engineer.title')}
          </h2>
          <div className="about-define-body">
            {/* Split like the intro above, so the two paragraphs breathe the same
                way. `pre-line` would only break the line, not space it. */}
            {t('about.design_engineer.body')
              .split('\n')
              .map(paragraph => (
                <p key={paragraph}>{renderRichText(paragraph)}</p>
              ))}
          </div>
        </section>

        {/* The path. A rail rather than a column: ten entries stacked vertically
            read as a CV, and this is a story with a direction. */}
        <section className="about-rail-section" aria-label={t('about.moments.aria')}>
          <ol className="about-rail" ref={railRef}>
            {MOMENTS.map((step, index) => {
              const link = MOMENT_LINKS[step]
              const title = t(`about.moments.${step}.title`)
              return (
                <li
                  key={step}
                  className="about-card"
                  data-current={step === CURRENT || undefined}
                  ref={element => {
                    cardRefs.current[index] = element
                  }}
                >
                  <Eyebrow as="span" variant="quiet" className="about-card-year">
                    {t(`about.moments.${step}.year`)}
                  </Eyebrow>
                  <h2 className="about-card-title">
                    {link ? (
                      <a
                        className="about-card-link"
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {title}
                      </a>
                    ) : (
                      title
                    )}
                  </h2>
                  <p className="about-card-body">
                    {renderRichText(t(`about.moments.${step}.body`))}
                  </p>
                </li>
              )
            })}
          </ol>

          <div className="about-dots">
            {MOMENTS.map((step, index) => (
              <button
                key={step}
                type="button"
                className="about-dot tap-44"
                aria-current={index === active || undefined}
                aria-label={t(`about.moments.${step}.year`)}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
        </section>

        {/* Away from the screen. The four photos are one scattered pile, not a
            grid: on desktop they cluster beside the paragraph, on a phone they
            split into a band above and a band below it and bleed past the
            gutter, so the text still gets the full measure. Placement is
            absolute inside each band, which is why the DOM order here is the
            reading order and not the visual one. */}
        <section className="about-hobbies" aria-label={t('about.hobbies.aria')}>
          <div className="about-hobbies-band about-hobbies-band--a">
            {HOBBIES.slice(0, 2).map(hobby => (
              <HobbyPhoto key={hobby.key} hobby={hobby} alt={t(hobby.altKey)} />
            ))}
          </div>

          <div className="about-prose about-prose--outro">
            <p>{renderRichText(t('about.outro'))}</p>
          </div>

          <div className="about-hobbies-band about-hobbies-band--b">
            {HOBBIES.slice(2).map(hobby => (
              <HobbyPhoto key={hobby.key} hobby={hobby} alt={t(hobby.altKey)} />
            ))}
          </div>
        </section>

        <div className="about-cta">
          <p className="about-cta-line">{t('about.cta.line')}</p>
          {/* The shared button geometry, not a local one: every call to action
              that drew its own capsule is how the squashed pills got in. */}
          <div className="about-cta-actions">
            <ButtonLink to="/services" variant="primary">
              {t('about.cta.services')}
            </ButtonLink>
            <ButtonLink to={getMailtoUrl()} variant="secondary">
              {t('about.cta.mail')}
            </ButtonLink>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
})

About.displayName = 'About'

export default About
