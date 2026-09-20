#!/usr/bin/env node
/**
 * Generates public/sitemap.xml.
 *
 *   node scripts/build-sitemap.mjs          # write the file
 *   node scripts/build-sitemap.mjs --check  # exit 1 if out of date
 *
 * Why a generator: the file used to be hand-maintained, and it drifted. The
 * eighteen case studies at /:lang/project/:id — the actual portfolio — were
 * missing entirely, so 54 URLs were invisible to anything that starts from the
 * sitemap. A list nobody can forget to update is the only kind that stays true.
 *
 * Both inputs are the same ones the app itself uses:
 *   - ROUTE_CONFIGS in src/utils/seo.ts (which routes exist, and which are
 *     noindex — those are excluded, a sitemap entry for a noindexed page is a
 *     contradiction search engines report as an error);
 *   - src/data/matchItems.json for the project ids, itself generated from
 *     content/projects/.
 *
 * ROUTE_CONFIGS is parsed rather than imported because it is TypeScript and
 * this script runs in plain node during the build. The parse is asserted below:
 * if the shape of that object ever changes, this fails loudly instead of
 * quietly emitting half a sitemap.
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SEO_TS = join(ROOT, 'src/utils/seo.ts')
const ITEMS = join(ROOT, 'src/data/matchItems.json')
const OUT = join(ROOT, 'public/sitemap.xml')

const ORIGIN = 'https://www.paolo.design'
const LANGS = [
  { prefix: 'en', hreflang: 'en' },
  { prefix: 'it', hreflang: 'it' },
  { prefix: 'dk', hreflang: 'da' },
]
const X_DEFAULT = 'en'

// ---------- routes ----------
const seoSrc = readFileSync(SEO_TS, 'utf8')
const configBlock = /export const ROUTE_CONFIGS[^{]*\{([\s\S]*?)\n\}/.exec(seoSrc)
if (!configBlock) throw new Error('Could not locate ROUTE_CONFIGS in src/utils/seo.ts')

const routes = []
const entryRe = /^\s*'?([a-zA-Z-]+)'?\s*:\s*\{([^}]*)\}/gm
for (let m; (m = entryRe.exec(configBlock[1]));) {
  const [, key, body] = m
  const path = /path:\s*'([^']*)'/.exec(body)?.[1]
  if (!path) continue
  routes.push({
    key,
    path,
    noindex: /noindex:\s*true/.test(body),
    priority: Number(/priority:\s*([\d.]+)/.exec(body)?.[1] ?? 0.5),
    changeFreq: /changeFreq:\s*'([^']*)'/.exec(body)?.[1] ?? 'monthly',
  })
}
if (routes.length < 10) {
  throw new Error(`Parsed only ${routes.length} routes from ROUTE_CONFIGS — the parser broke`)
}

const projectCfg = routes.find(r => r.key === 'project')
const staticRoutes = routes.filter(
  r => !r.noindex && r.key !== 'not-found' && r.key !== 'project' && !r.path.includes('*'),
)

// ---------- projects ----------
// `showInHome: false` is the flag ProjectPage guards on — those ids redirect to
// /home instead of rendering. A sitemap entry for a URL that redirects is an
// error every search console reports, so they are left out here too.
const items = JSON.parse(readFileSync(ITEMS, 'utf8'))
const projectFiles = readdirSync(join(ROOT, 'content/projects'))
const projectRoutes = items
  .filter(item => item.showInHome)
  .map(item => ({
    key: `project/${item.id}`,
    path: `project/${item.id}`,
    priority: projectCfg?.priority ?? 0.6,
    changeFreq: projectCfg?.changeFreq ?? 'monthly',
    sources: projectFiles
      .filter(f => f.startsWith(`${String(item.id).padStart(2, '0')}-`))
      .map(f => `content/projects/${f}`),
  }))

// ---------- lastmod ----------
// One date per URL, from the last commit that touched what the page is made of:
// the case studies from their markdown, the static routes from the page
// component and the component folder that renders its content. The same date
// on 69 URLs (what this file had for a month) tells a crawler nothing about
// which pages changed; a date per page tells it where to come back first.
//
// Git rather than the clock so a build produces the same file twice in a row,
// which --check depends on. Where git is missing or the path has no history,
// the date already in the committed sitemap (or --lastmod=) stands in, and the
// file stays valid. Uncommitted edits show up in lastmod at the next
// `sitemap:build` after their commit.
const STATIC_SOURCES = {
  home: ['src/pages/Home.tsx', 'src/components/home'],
  match: ['src/pages/Match.tsx', 'src/components/match'],
  manifesto: ['src/pages/Manifesto.tsx'],
  services: ['src/pages/Services.tsx'],
  about: ['src/pages/About.tsx'],
  privacy: ['src/pages/PrivacyPolicy.tsx', 'src/components/legal'],
  'cookie-policy': ['src/pages/CookiePolicy.tsx', 'src/components/legal'],
}
for (const route of staticRoutes) route.sources = STATIC_SOURCES[route.key] ?? []

const all = [...staticRoutes, ...projectRoutes]

const argDate = process.argv.find(a => a.startsWith('--lastmod='))?.split('=')[1]
const previous = (() => {
  try {
    return /<lastmod>([\d-]+)<\/lastmod>/.exec(readFileSync(OUT, 'utf8'))?.[1]
  } catch {
    return undefined
  }
})()
const FALLBACK = argDate ?? previous ?? '2026-01-01'
if (!/^\d{4}-\d{2}-\d{2}$/.test(FALLBACK)) throw new Error(`Bad --lastmod: ${FALLBACK}`)

const gitDate = paths => {
  if (argDate || paths.length === 0) return FALLBACK
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...paths], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : FALLBACK
  } catch {
    return FALLBACK
  }
}
for (const route of all) route.lastmod = gitDate(route.sources)

// ---------- render ----------
const alternates = path =>
  [
    ...LANGS.map(
      l =>
        `    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${ORIGIN}/${l.prefix}/${path}"/>`,
    ),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/${X_DEFAULT}/${path}"/>`,
  ].join('\n')

const urls = []
for (const route of all) {
  for (const lang of LANGS) {
    urls.push(
      [
        '  <url>',
        `    <loc>${ORIGIN}/${lang.prefix}/${route.path}</loc>`,
        `    <lastmod>${route.lastmod}</lastmod>`,
        `    <changefreq>${route.changeFreq}</changefreq>`,
        `    <priority>${route.priority.toFixed(1)}</priority>`,
        alternates(route.path),
        '  </url>',
      ].join('\n'),
    )
  }
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml">

  <!--
    GENERATED by scripts/build-sitemap.mjs — do not edit by hand.
    Run \`npm run sitemap:build\` after adding a route or a project.

    Three language variants (en, it, dk→da) for every indexable route, plus one
    entry per case study at /:lang/project/:id. Excluded: /design-system
    (developer-only), NotFound, and the noindexed semi-hidden pages
    (/world, /contemporary, /queer, /allarme-regio) — see ROUTE_CONFIGS in
    src/utils/seo.ts, which is where all of that is decided.
    Root / is a server-side 302 to /:lang/home by Accept-Language (server/index.js),
    then the app follows the stored language preference on later visits.
  -->

${urls.join('\n')}
</urlset>
`

if (process.argv.includes('--check')) {
  let current = ''
  try {
    current = readFileSync(OUT, 'utf8')
  } catch {
    /* missing counts as out of date */
  }
  if (current.replace(/\r\n/g, '\n') !== xml) {
    console.error('STALE public/sitemap.xml is out of date (run: npm run sitemap:build)')
    process.exit(1)
  }
  console.log(`public/sitemap.xml is in sync (${urls.length} URLs)`)
} else {
  writeFileSync(OUT, xml, 'utf8')
  console.log(
    `Wrote public/sitemap.xml — ${urls.length} URLs (${all.length} routes x ${LANGS.length} languages)`,
  )
}
