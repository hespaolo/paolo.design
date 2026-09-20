import type { Lang } from './routeState'

export const SITE_ORIGIN = 'https://www.paolo.design'

export type OgImage = { url: string; width: number; height: number }

export const DEFAULT_OG_IMAGE: OgImage = {
  url: `${SITE_ORIGIN}/bono-bw.webp`,
  width: 1200,
  height: 1200,
}

/* Each case study shares its own cover, not the portrait every other page uses.
   Generated from the project's first image by `npm run images:og` into
   public/og/, 1200x630 JPG: the shape and format every link preview reads. */
export const projectOgImage = (id: number): OgImage => ({
  url: `${SITE_ORIGIN}/og/project-${id}.jpg`,
  width: 1200,
  height: 630,
})

export type RouteKey =
  | 'home'
  | 'match'
  | 'art'
  | 'allarme-regio'
  | 'contemporary'
  | 'queer'
  | 'manifesto'
  | 'services'
  | 'about'
  | 'contact'
  | 'thank-you'
  | 'project'
  | 'design-system'
  | 'privacy'
  | 'cookie-policy'
  | 'not-found'

export const SEO_LANGS: Lang[] = ['en', 'it', 'dk']

// hreflang uses ISO 639-1 — Danish is "da", not "dk" (the route prefix happens to be "dk").
export const HREFLANG_FOR_LANG: Record<Lang, string> = {
  en: 'en',
  it: 'it',
  dk: 'da',
}

export const OG_LOCALE_FOR_LANG: Record<Lang, string> = {
  en: 'en_US',
  it: 'it_IT',
  dk: 'da_DK',
}

type RouteConfig = {
  path: string // URL slug (no leading slash)
  noindex?: boolean
  changeFreq?: 'monthly' | 'yearly'
  priority?: number
  isCreativeWork?: boolean // emit per-page CreativeWork JSON-LD
}

export const ROUTE_CONFIGS: Record<RouteKey, RouteConfig> = {
  home: { path: 'home', priority: 1.0 },
  match: { path: 'match', priority: 0.9 },
  // art / contemporary / queer / allarme-regio are semi-hidden pages (not in
  // the main navigation): noindex for now, dedicated case studies will follow.
  // The room was at /world until every label on the site — the menu, this
  // page's own SEO title, the home section — turned out to say "art" instead.
  art: { path: 'art', priority: 0.8, noindex: true },
  'allarme-regio': { path: 'allarme-regio', priority: 0.7, isCreativeWork: true, noindex: true },
  contemporary: { path: 'contemporary', priority: 0.7, isCreativeWork: true, noindex: true },
  queer: { path: 'queer', priority: 0.7, isCreativeWork: true, noindex: true },
  manifesto: { path: 'manifesto', priority: 0.8 },
  // The page that has to convert: same priority as /match, above /manifesto.
  services: { path: 'services', priority: 0.9 },
  about: { path: 'about', priority: 0.7 },
  /* The paid-traffic pair. Both noindex: /contact is the landing the Google Ads
     campaigns point at, and an ad landing page has no business competing with
     /services in the organic results for the same intent. /thank-you is the
     conversion itself — a page that only exists after a form submission, and
     one that must never be reachable from a search result, or every visit to it
     would count as a lead that nobody actually sent. */
  contact: { path: 'contact', noindex: true },
  'thank-you': { path: 'thank-you', noindex: true },
  // Per-project case-study pages live at /:lang/project/:id. The slug here is the
  // shared base — Seo receives per-project title/description overrides at runtime.
  project: { path: 'project', priority: 0.6, isCreativeWork: true },
  'design-system': { path: 'design-system', noindex: true },
  privacy: { path: 'privacy', priority: 0.3, changeFreq: 'yearly' },
  'cookie-policy': { path: 'cookie-policy', priority: 0.3, changeFreq: 'yearly' },
  'not-found': { path: '*', noindex: true },
}

/**
 * `pathOverride` is the path after the language prefix, for routes whose URL
 * carries a parameter. Without it all eighteen case studies declared the same
 * canonical — `/:lang/project`, a URL that does not exist — which reads to a
 * search engine as an instruction to drop every one of them.
 */
export function canonicalUrl(routeKey: RouteKey, lang: Lang, pathOverride?: string): string {
  const cfg = ROUTE_CONFIGS[routeKey]
  // For not-found we still produce a canonical pointing to home — noindex means it won't matter.
  const slug = pathOverride ?? (routeKey === 'not-found' ? 'home' : cfg.path)
  return `${SITE_ORIGIN}/${lang}/${slug}`
}

export function hreflangAlternates(
  routeKey: RouteKey,
  pathOverride?: string,
): Array<{ hreflang: string; href: string }> {
  if (routeKey === 'not-found') return []
  const slug = pathOverride ?? ROUTE_CONFIGS[routeKey].path
  const langs: Lang[] = SEO_LANGS
  const alternates = langs.map(l => ({
    hreflang: HREFLANG_FOR_LANG[l],
    href: `${SITE_ORIGIN}/${l}/${slug}`,
  }))
  alternates.push({ hreflang: 'x-default', href: `${SITE_ORIGIN}/en/${slug}` })
  return alternates
}

/**
 * `name` is the work itself ("Corners Torino"), not the page title around it:
 * a CreativeWork called "Corners Torino | Case study by Paolo Frassato" names
 * the page, not the project. Falls back to the title for pages that have no
 * separate name.
 */
export type CreativeWorkExtras = {
  name?: string
  image?: string
  /** Year (or full date) the work was made; the project's frontmatter `year`. */
  dateCreated?: string
  /** What kind of work it is: the project's category, or "Website" for the sites. */
  genre?: string
  /** The project's technologies: what it was made with, as a search engine reads it. */
  keywords?: string[]
}

export function creativeWorkJsonLd(
  routeKey: RouteKey,
  lang: Lang,
  title: string,
  description: string,
  pathOverride?: string,
  { name, image, dateCreated, genre, keywords }: CreativeWorkExtras = {},
) {
  const url = canonicalUrl(routeKey, lang, pathOverride)
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    '@id': `${url}#work`,
    name: name ?? title,
    description,
    url,
    ...(image ? { image } : {}),
    ...(dateCreated ? { dateCreated } : {}),
    ...(genre ? { genre } : {}),
    ...(keywords && keywords.length > 0 ? { keywords: keywords.join(', ') } : {}),
    inLanguage: HREFLANG_FOR_LANG[lang],
    creator: { '@id': `${SITE_ORIGIN}/#paolo` },
    isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
  }
}

export type Breadcrumb = { name: string; path: string }

/**
 * `path` is the slug after the language prefix ("home", "match", "project/17").
 * Two items minimum: a trail of one is the page pointing at itself, which no
 * search engine renders.
 */
export function breadcrumbJsonLd(lang: Lang, items: Breadcrumb[]) {
  if (items.length < 2) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_ORIGIN}/${lang}/${item.path}`,
    })),
  }
}
