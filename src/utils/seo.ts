import type { Lang } from './routeState'

export const SITE_ORIGIN = 'https://www.paolo.design'

export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/bono-bw.webp`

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

export function creativeWorkJsonLd(
  routeKey: RouteKey,
  lang: Lang,
  title: string,
  description: string,
  pathOverride?: string,
) {
  const url = canonicalUrl(routeKey, lang, pathOverride)
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    '@id': `${url}#work`,
    name: title,
    description,
    url,
    inLanguage: HREFLANG_FOR_LANG[lang],
    creator: { '@id': `${SITE_ORIGIN}/#paolo` },
    isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
  }
}
