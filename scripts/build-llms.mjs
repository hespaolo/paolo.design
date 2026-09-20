#!/usr/bin/env node
/**
 * Generates public/llms.txt and public/llms-full.txt.
 *
 *   node scripts/build-llms.mjs          # write both files
 *   node scripts/build-llms.mjs --check  # exit 1 if either is out of date
 *
 * Why a generator: both files were hand-maintained and both had drifted. They
 * were still pointing at /world (a route that now 301s to /art), they listed
 * pages that are noindex as if they were primary, and llms-full.txt described
 * fifteen case studies when the site had sixteen — NUCLEO, the most recent one,
 * was simply missing. These are the two files AI assistants read to find out
 * what this site is: a stale answer there is worse than no answer.
 *
 * Inputs, all of them the same ones the app itself uses:
 *   - content/llms/profile.md — the hand-written parts (bio, background,
 *     skills, contact). They have no other source in the codebase.
 *   - ROUTE_CONFIGS in src/utils/seo.ts — which routes exist, and which are
 *     noindex. Parsed rather than imported, same as build-sitemap.mjs, because
 *     it is TypeScript and this runs in plain node during the build.
 *   - src/data/matchItems.json — the case studies, itself generated from
 *     content/projects/.
 *   - src/i18n/en.json — every string, so the copy here is the copy on the site.
 *
 * English only, on purpose: one canonical file is the de-facto convention, and
 * it declares the it/dk variants of every route rather than duplicating them.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SEO_TS = join(ROOT, 'src/utils/seo.ts')
const ITEMS = join(ROOT, 'src/data/matchItems.json')
const I18N = join(ROOT, 'src/i18n/en.json')
const PROFILE = join(ROOT, 'content/llms/profile.md')
const OUT_INDEX = join(ROOT, 'public/llms.txt')
const OUT_FULL = join(ROOT, 'public/llms-full.txt')

const ORIGIN = 'https://www.paolo.design'
const LANG = 'en'

// ---------- inputs ----------
const t = JSON.parse(readFileSync(I18N, 'utf8'))
const items = JSON.parse(readFileSync(ITEMS, 'utf8'))

/** Slice content/llms/profile.md on its `@section` markers. */
const profile = (() => {
  const src = readFileSync(PROFILE, 'utf8')
  const out = {}
  const re = /<!--\s*@section\s+([a-z-]+)\s*-->\n([\s\S]*?)(?=\n<!--\s*@section|\s*$)/g
  for (let m; (m = re.exec(src)); ) out[m[1]] = m[2].trim()
  return out
})()

const section = name => {
  const value = profile[name]
  if (!value) throw new Error(`Missing "@section ${name}" in content/llms/profile.md`)
  return value
}

// ---------- routes ----------
// Same parse as build-sitemap.mjs: if the shape of ROUTE_CONFIGS ever changes,
// both fail loudly rather than quietly emitting half a file.
const routes = (() => {
  const src = readFileSync(SEO_TS, 'utf8')
  const block = /export const ROUTE_CONFIGS[^{]*\{([\s\S]*?)\n\}/.exec(src)
  if (!block) throw new Error('Could not locate ROUTE_CONFIGS in src/utils/seo.ts')
  const parsed = []
  const entryRe = /^\s*'?([a-zA-Z-]+)'?\s*:\s*\{([^}]*)\}/gm
  for (let m; (m = entryRe.exec(block[1])); ) {
    const [, key, body] = m
    const path = /path:\s*'([^']*)'/.exec(body)?.[1]
    if (!path) continue
    parsed.push({ key, path, noindex: /noindex:\s*true/.test(body) })
  }
  if (parsed.length < 10) {
    throw new Error(`Parsed only ${parsed.length} routes from ROUTE_CONFIGS — the parser broke`)
  }
  return parsed
})()

/* Human labels for the route list. Every route that ends up in the output must
   have one: a route added to ROUTE_CONFIGS without a label here fails the build
   instead of shipping a bullet that reads "undefined". */
const ROUTE_LABELS = {
  home: 'Home',
  match: 'Projects — swipe & match',
  manifesto: 'Manifesto',
  services: 'Services & pricing',
  about: 'About',
  art: 'My art — 3D room',
  'allarme-regio': 'Allarme Regio',
  contemporary: 'Contemporary',
  queer: 'Queer',
  privacy: 'Privacy Policy',
  'cookie-policy': 'Cookie Policy',
}

/* /contact and /thank-you are the Google Ads landing pair, not content. Listing
   them here would advertise to every AI crawler a form to submit and a
   conversion page to hit, and /thank-you counts a lead when it is reached. */
const SKIP_ROUTES = new Set(['project', 'not-found', 'design-system', 'contact', 'thank-you'])
const LEGAL_ROUTES = new Set(['privacy', 'cookie-policy'])

const listed = routes.filter(r => !SKIP_ROUTES.has(r.key))
for (const r of listed) {
  if (!ROUTE_LABELS[r.key]) {
    throw new Error(`Route "${r.key}" has no entry in ROUTE_LABELS (scripts/build-llms.mjs)`)
  }
}

const primary = listed.filter(r => !r.noindex && !LEGAL_ROUTES.has(r.key))
const experimental = listed.filter(r => r.noindex)
const legal = listed.filter(r => LEGAL_ROUTES.has(r.key))

const url = path => `${ORIGIN}/${LANG}/${path}`
const routeDescription = key => t[`seo.${key}.description`] ?? ''

// ---------- copy normalisation ----------
/* The i18n copy carries the site's own emphasis markers. `**bold**` and
   `*italic*` are standard markdown and survive; `__underline__` is ours alone
   and means nothing to a reader downstream, so it is flattened. */
const clean = (value = '') =>
  String(value)
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\s+$/gm, '')
    .trim()

/** Collect match.items.N.<prefix>.0, .1, … until the run stops. */
const seq = (id, prefix, suffix = '') => {
  const out = []
  for (let i = 0; ; i++) {
    const value = t[`match.items.${id}.${prefix}.${i}${suffix}`]
    if (value === undefined) break
    out.push(value)
  }
  return out
}

// ---------- projects ----------
/* `showInHome: false` is the flag ProjectPage guards on — those ids redirect to
   /home instead of rendering, exactly as in build-sitemap.mjs. */
const projects = items
  .filter(item => item.showInHome)
  .map(item => {
    const id = item.id
    const base = `match.items.${id}`
    const steps = []
    for (let i = 0; ; i++) {
      const title = t[`${base}.projectDetails.steps.${i}.title`]
      const content = t[`${base}.projectDetails.steps.${i}.content`]
      if (title === undefined && content === undefined) break
      steps.push({
        title,
        content,
        link: t[`${base}.projectDetails.steps.${i}.link`],
        linkLabel: t[`${base}.projectDetails.steps.${i}.linkLabel`],
      })
    }
    return {
      id,
      year: item.year,
      category: item.category,
      context: item.context,
      client: item.client,
      company: item.company,
      companyLink: item.companyLink,
      teamSize: item.teamSize,
      title: t[`${base}.title`],
      subtitle: t[`${base}.subtitle`],
      description: t[`${base}.projectDetails.description`],
      role: t[`${base}.projectDetails.role`],
      steps,
      technologies: seq(id, 'projectDetails.technologies'),
      achievements: seq(id, 'projectDetails.achievements'),
    }
  })

const missingTitles = projects.filter(p => !p.title).map(p => p.id)
if (missingTitles.length) {
  throw new Error(`No i18n title for project ids: ${missingTitles.join(', ')}`)
}

const teamLabel = size => {
  if (size == null) return null
  return size <= 1
    ? t['project.meta.team.solo']
    : t['project.meta.team.value'].replace('{n}', String(size))
}

const projectMeta = p =>
  [
    p.year && `**Year**: ${p.year}`,
    p.category && `**Type**: ${p.category}`,
    p.context && `**Context**: ${t[`project.context.${p.context}`] ?? p.context}`,
    p.client && `**Client**: ${p.client}`,
    teamLabel(p.teamSize) && `**Team**: ${teamLabel(p.teamSize)}`,
  ]
    .filter(Boolean)
    .join(' · ')

// ---------- services ----------
const packages = []
for (let i = 0; ; i++) {
  const name = t[`services.packages.${i}.name`]
  if (name === undefined) break
  const list = suffix => {
    const out = []
    for (let j = 0; ; j++) {
      const value = t[`services.packages.${i}.${suffix}.${j}`]
      if (value === undefined) break
      out.push(value)
    }
    return out
  }
  packages.push({
    name,
    price: t[`services.packages.${i}.price`],
    priceNote: t[`services.packages.${i}.price_note`],
    forWho: t[`services.packages.${i}.for_who`],
    includes: list('includes'),
    excludes: list('excludes'),
    timeline: t[`services.packages.${i}.timeline_value`],
    revisions: t[`services.packages.${i}.revisions_value`],
    effort: t[`services.packages.${i}.effort_value`],
    support: t[`services.packages.${i}.support_value`],
    upsell: t[`services.packages.${i}.upsell.title`] && {
      title: t[`services.packages.${i}.upsell.title`],
      price: t[`services.packages.${i}.upsell.price`],
      body: t[`services.packages.${i}.upsell.body`],
    },
  })
}
if (packages.length < 3) throw new Error(`Parsed only ${packages.length} service packages`)

const seqPairs = (prefix, aKey, bKey) => {
  const out = []
  for (let i = 0; ; i++) {
    const a = t[`${prefix}.${i}.${aKey}`]
    if (a === undefined) break
    out.push({ a, b: t[`${prefix}.${i}.${bKey}`] })
  }
  return out
}
const terms = seqPairs('services.terms', 'q', 'a')
const glossary = seqPairs('services.glossary', 'term', 'body')
// `processSteps`, not `process`: the global is needed a few lines below.
const processSteps = seqPairs('services.process', 'title', 'body')

// ---------- render: llms.txt ----------
const indexTxt = `# Paolo Frassato, paolo.design

> ${section('tagline')}

${section('site-intro')}

## Primary pages

${primary
  .map(r => `- [${ROUTE_LABELS[r.key]}](${url(r.path)}): ${routeDescription(r.key)}`)
  .join('\n')}

## Project case studies

Every case study also exists at \`/it/project/{id}\` and \`/dk/project/{id}\`.

${projects.map(p => `- [${p.title}](${url(`project/${p.id}`)}): ${clean(p.subtitle)}`).join('\n')}

## Experimental pages

Reachable and readable, but marked \`noindex\`: they are visual experiments, not case studies.

${experimental
  .map(r => `- [${ROUTE_LABELS[r.key]}](${url(r.path)}): ${routeDescription(r.key)}`)
  .join('\n')}

## About Paolo

${section('about-paolo-short')}

## Legal

${legal.map(r => `- [${ROUTE_LABELS[r.key]}](${url(r.path)})`).join('\n')}

## Optional

- [Full content dump for LLMs](${ORIGIN}/llms-full.txt): Long-form text of the entire portfolio, ideal for ingestion.
- [Sitemap](${ORIGIN}/sitemap.xml): Machine-readable URL list with language alternates.
- Contact: paolo.frassato@gmail.com | [Instagram](https://www.instagram.com/http.paolo.design/) | [LinkedIn](https://www.linkedin.com/in/paolo-frassato/)
`

// ---------- render: llms-full.txt ----------
const projectBlock = p => {
  const parts = [`## Project: ${p.title}`, '']
  parts.push(`**URL**: ${url(`project/${p.id}`)}`)
  if (p.subtitle) parts.push(`**Subtitle**: ${clean(p.subtitle)}`)
  const meta = projectMeta(p)
  if (meta) parts.push(meta)
  if (p.company && p.companyLink) parts.push(`**Live**: ${p.company} — ${p.companyLink}`)
  parts.push('')
  if (p.description) parts.push(clean(p.description), '')
  if (p.role) parts.push(`**Role**: ${clean(p.role)}`, '')
  for (const step of p.steps) {
    if (step.title) parts.push(`### ${clean(step.title)}`, '')
    if (step.content) parts.push(clean(step.content), '')
    if (step.link) parts.push(`${clean(step.linkLabel) || 'Link'}: ${step.link}`, '')
  }
  if (p.technologies.length)
    parts.push(`**Tools and disciplines**: ${p.technologies.join(', ')}.`, '')
  if (p.achievements.length) {
    parts.push('**Highlights**:', ...p.achievements.map(a => `- ${clean(a)}`), '')
  }
  return parts
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const packageBlock = p => {
  const parts = [`### ${p.name} — ${p.price}`, '']
  if (p.forWho) parts.push(clean(p.forWho), '')
  if (p.includes.length) parts.push('**Included**:', ...p.includes.map(i => `- ${clean(i)}`), '')
  if (p.excludes.length)
    parts.push('**Not included**:', ...p.excludes.map(i => `- ${clean(i)}`), '')
  const facts = [
    p.timeline && `Delivery: ${p.timeline}`,
    p.revisions && `Revisions: ${p.revisions}`,
    p.effort && `Your time: ${p.effort}`,
    p.support && `Technical support: ${p.support}`,
  ].filter(Boolean)
  if (facts.length) parts.push(facts.join(' · '), '')
  if (p.upsell) {
    parts.push(
      `**Optional add-on — ${p.upsell.title} (${p.upsell.price})**: ${clean(p.upsell.body)}`,
      '',
    )
  }
  return parts
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const fullTxt = `# Paolo Frassato, paolo.design (full)

${section('full-intro')}

---

${section('who')}

---

## Site map

The site is available in three languages: English (en), Italian (it), and Danish (dk). All routes are language-prefixed: \`${ORIGIN}/{lang}/{path}\`.

${primary.map(r => `- \`/${r.path}\`: ${routeDescription(r.key)}`).join('\n')}

Not indexed, but public:

${experimental.map(r => `- \`/${r.path}\`: ${routeDescription(r.key)}`).join('\n')}

Legal:

${legal.map(r => `- \`/${r.path}\`: ${routeDescription(r.key)}`).join('\n')}

Case studies live at \`/{lang}/project/{id}\`.

---

${projects.map(projectBlock).join('\n\n---\n\n')}

---

## Services and pricing

${clean(t['services.price_note'])}

${packages.map(packageBlock).join('\n\n')}

### Commercial terms

${terms.map(x => `**${clean(x.a)}**\n${clean(x.b)}`).join('\n\n')}

### Glossary

${glossary.map(x => `**${clean(x.a)}**\n${clean(x.b)}`).join('\n\n')}

### Process

${processSteps.map((x, i) => `${i + 1}. **${clean(x.a)}** ${clean(x.b)}`).join('\n')}

---

${section('privacy')}
`

// ---------- write / check ----------
const targets = [
  { path: OUT_INDEX, name: 'public/llms.txt', content: indexTxt },
  { path: OUT_FULL, name: 'public/llms-full.txt', content: fullTxt },
]

if (process.argv.includes('--check')) {
  let stale = false
  for (const target of targets) {
    let current = ''
    try {
      current = readFileSync(target.path, 'utf8')
    } catch {
      /* missing counts as out of date */
    }
    if (current.replace(/\r\n/g, '\n') !== target.content) {
      console.error(`STALE ${target.name} is out of date (run: npm run llms:build)`)
      stale = true
    }
  }
  if (stale) process.exit(1)
  console.log(`llms.txt and llms-full.txt are in sync (${projects.length} case studies)`)
} else {
  for (const target of targets) writeFileSync(target.path, target.content, 'utf8')
  console.log(
    `Wrote public/llms.txt and public/llms-full.txt — ${primary.length} primary routes, ${projects.length} case studies, ${packages.length} packages`,
  )
}
