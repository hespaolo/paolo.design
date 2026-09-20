import { memo, useEffect } from 'react'
import { Helmet } from 'react-helmet-async'
import { useI18n } from '../../i18n'
import {
  breadcrumbJsonLd,
  canonicalUrl,
  creativeWorkJsonLd,
  DEFAULT_OG_IMAGE,
  hreflangAlternates,
  OG_LOCALE_FOR_LANG,
  ROUTE_CONFIGS,
  type Breadcrumb,
  type CreativeWorkExtras,
  type OgImage,
  type RouteKey,
} from '../../utils/seo'

type SeoProps = {
  routeKey: RouteKey
  /** Optional explicit overrides — by default Seo pulls titles/descriptions from i18n. */
  titleOverride?: string
  descriptionOverride?: string
  /** Path after the language prefix, for parameterised routes (e.g. "project/3"). */
  pathOverride?: string
  /** Optional extra JSON-LD blob (e.g. ItemList, Article). Merged alongside the per-route default. */
  extraJsonLd?: object
  /** Name of the work in the CreativeWork JSON-LD, when it differs from the page title. */
  workName?: string
  /** Link-preview image; defaults to the site portrait. */
  image?: OgImage
  /** Extra CreativeWork fields for case studies: dateCreated, genre, keywords. */
  work?: Pick<CreativeWorkExtras, 'dateCreated' | 'genre' | 'keywords'>
  /**
   * Trail for the BreadcrumbList. By default every indexable page except the
   * home gets `Home > Page` (case studies `Home > Projects > Page`), the last
   * label being the page title before its first " | ". Pass an explicit trail
   * to override, or an empty array to emit none.
   */
  breadcrumbs?: Breadcrumb[]
}

const Seo = memo(
  ({
    routeKey,
    titleOverride,
    descriptionOverride,
    pathOverride,
    extraJsonLd,
    workName,
    image = DEFAULT_OG_IMAGE,
    work,
    breadcrumbs,
  }: SeoProps) => {
    const { t, lang } = useI18n()
    const cfg = ROUTE_CONFIGS[routeKey]

    const title = titleOverride ?? t(`seo.${routeKey}.title`)
    const description = descriptionOverride ?? t(`seo.${routeKey}.description`)
    const canonical = canonicalUrl(routeKey, lang, pathOverride)
    const alternates = hreflangAlternates(routeKey, pathOverride)
    const ogLocale = OG_LOCALE_FOR_LANG[lang]
    const robots = cfg.noindex
      ? 'noindex, follow'
      : 'index, follow, max-image-preview:large, max-snippet:-1'

    const jsonLd = cfg.isCreativeWork
      ? creativeWorkJsonLd(routeKey, lang, title, description, pathOverride, {
          name: workName,
          image: image === DEFAULT_OG_IMAGE ? undefined : image.url,
          ...work,
        })
      : null

    const trail: Breadcrumb[] =
      breadcrumbs ??
      (cfg.noindex || routeKey === 'home' || routeKey === 'not-found'
        ? []
        : [
            { name: t('nav.home'), path: ROUTE_CONFIGS.home.path },
            ...(routeKey === 'project'
              ? [{ name: t('seo.breadcrumb.projects'), path: ROUTE_CONFIGS.match.path }]
              : []),
            { name: title.split(' | ')[0].trim(), path: pathOverride ?? cfg.path },
          ])
    const breadcrumbLd = breadcrumbJsonLd(lang, trail)

    // The tab title is a running marquee (see AnimatedTitle), so `document.title`
    // cannot be used to find out which page we are on. Publish the real, human
    // title here instead — RouteAnnouncer reads it to announce route changes.
    useEffect(() => {
      if (typeof document === 'undefined') return
      document.documentElement.setAttribute('data-route-title', title)
    }, [title])

    // Prerender readiness: after Helmet has flushed (next animation frame after
    // mount), mark the document so the prerender script can capture HTML with
    // the right per-route meta — even when this Seo lives inside a lazy chunk.
    useEffect(() => {
      if (typeof window === 'undefined') return
      if (!window.location.search.includes('prerender=1')) return
      const html = document.documentElement
      html.setAttribute('data-seo-applied', 'false')
      let raf2 = 0
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          html.setAttribute('data-seo-applied', 'true')
        })
      })
      return () => {
        cancelAnimationFrame(raf1)
        if (raf2) cancelAnimationFrame(raf2)
      }
    }, [routeKey, lang, title, description])

    return (
      <Helmet>
        <html lang={lang === 'dk' ? 'da' : lang} />
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="robots" content={robots} />
        <link rel="canonical" href={canonical} />

        {alternates.map(alt => (
          <link key={alt.hreflang} rel="alternate" hrefLang={alt.hreflang} href={alt.href} />
        ))}

        <meta property="og:type" content={cfg.isCreativeWork ? 'article' : 'website'} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:site_name" content="PAOLO.DESIGN" />
        <meta property="og:locale" content={ogLocale} />
        <meta property="og:image" content={image.url} />
        <meta property="og:image:width" content={String(image.width)} />
        <meta property="og:image:height" content={String(image.height)} />
        <meta property="og:image:alt" content={title} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={image.url} />

        {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
        {breadcrumbLd && <script type="application/ld+json">{JSON.stringify(breadcrumbLd)}</script>}
        {extraJsonLd && <script type="application/ld+json">{JSON.stringify(extraJsonLd)}</script>}
      </Helmet>
    )
  },
)

Seo.displayName = 'Seo'

export default Seo
