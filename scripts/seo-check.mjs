#!/usr/bin/env node
/**
 * Checks the live site for the handful of things that actually decide whether
 * the SEO work reaches anyone.
 *
 *   npm run seo:check                    # check production
 *   npm run seo:check -- --origin=...    # check somewhere else (a preview, a
 *                                          local `PORT=4180 node server/index.js`)
 *
 * Every expected value is read from the repo rather than hardcoded: the number
 * of case studies comes from matchItems.json, the URL count from the generated
 * sitemap. A check that has to be edited by hand every time a project is added
 * is a check that goes stale and stops meaning anything.
 *
 * Exits 1 if anything fails, so it can go in CI later.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ORIGIN =
  process.argv
    .find(a => a.startsWith('--origin='))
    ?.split('=')[1]
    ?.replace(/\/$/, '') ?? 'https://www.paolo.design'

/* Six routes across the three languages and the two page types. Enough to prove
   the prerender is live without hammering the site. */
const SAMPLE = ['en/home', 'it/home', 'dk/home', 'en/services', 'en/about', 'en/project/16']

const GREEN = '\x1b[32m'
const RED = '\x1b[31m'
const DIM = '\x1b[2m'
const RESET = '\x1b[0m'

let failures = 0
const pass = msg => console.log(`  ${GREEN}✓${RESET} ${msg}`)
const fail = (msg, hint) => {
  failures++
  console.log(`  ${RED}✗${RESET} ${msg}`)
  if (hint) console.log(`    ${DIM}${hint}${RESET}`)
}

const md5 = s => createHash('md5').update(s).digest('hex')

async function get(path) {
  const url = `${ORIGIN}${path}`
  try {
    const res = await fetch(url, { redirect: 'follow' })
    return { ok: res.ok, status: res.status, body: await res.text() }
  } catch (error) {
    return { ok: false, status: 0, body: '', error: error.message }
  }
}

const titleOf = html =>
  /<title[^>]*>([\s\S]*?)<\/title>/.exec(html)?.[1].trim().replace(/\s+/g, ' ')
const canonicalsOf = html => [...html.matchAll(/rel="canonical"\s+href="([^"]*)"/g)].map(m => m[1])
const langOf = html => /<html[^>]*\blang="([a-z-]*)"/.exec(html)?.[1]

console.log(`\nSEO check — ${ORIGIN}\n`)

// ── 1. every route serves its own document ──────────────────────────────────
// The one that matters. When it fails, everything below it is noise: the site
// is one page as far as a search engine is concerned.
console.log('1. Each route serves its own page')
const pages = new Map()
for (const route of SAMPLE) {
  const res = await get(`/${route}`)
  if (!res.ok) {
    fail(`/${route} returned ${res.status || res.error}`)
    continue
  }
  pages.set(route, res.body)
}

const hashes = new Map()
for (const [route, html] of pages) {
  const h = md5(html)
  hashes.set(h, [...(hashes.get(h) ?? []), route])
}
const collisions = [...hashes.values()].filter(group => group.length > 1)
if (pages.size === 0) {
  fail('no page could be fetched')
} else if (collisions.length === 0) {
  pass(`${pages.size} routes, ${pages.size} different documents`)
} else {
  for (const group of collisions) {
    fail(
      `identical HTML: ${group.map(r => `/${r}`).join(', ')}`,
      'the prerendered pages are not being served — check the rewrite rules on the host',
    )
  }
}

// ── 2. per-route title, canonical and lang ──────────────────────────────────
console.log('\n2. Title, canonical and language per route')
for (const [route, html] of pages) {
  const lang = route.split('/')[0]
  const title = titleOf(html)
  const canonicals = canonicalsOf(html)
  const expected = `${ORIGIN}/${route}`
  // dk is the URL prefix; the html lang attribute is the ISO code, da.
  const expectedLang = lang === 'dk' ? 'da' : lang

  if (!title) fail(`/${route} has no <title>`)
  else if (canonicals.length !== 1) {
    fail(
      `/${route} has ${canonicals.length} canonical tags`,
      canonicals.length > 1
        ? 'the static defaults were not stripped — Google ignores conflicting canonicals'
        : 'no canonical at all',
    )
  } else if (canonicals[0] !== expected) {
    fail(`/${route} points its canonical at ${canonicals[0]}`, `expected ${expected}`)
  } else if (langOf(html) !== expectedLang) {
    fail(`/${route} declares lang="${langOf(html)}"`, `expected lang="${expectedLang}"`)
  } else {
    pass(`/${route} — ${title.slice(0, 58)}${title.length > 58 ? '…' : ''}`)
  }
}

// ── 3. llms.txt is current ──────────────────────────────────────────────────
console.log('\n3. llms.txt')
const expectedProjects = JSON.parse(
  readFileSync(join(ROOT, 'src/data/matchItems.json'), 'utf8'),
).filter(item => item.showInHome).length
const llms = await get('/llms.txt')
if (!llms.ok) {
  fail(`llms.txt returned ${llms.status || llms.error}`)
} else {
  // Count distinct case-study URLs, not every mention of "/project/": the file
  // also has a line explaining that /it/ and /dk/ variants exist.
  const listed = new Set(
    [...llms.body.matchAll(/paolo\.design\/[a-z]{2}\/project\/(\d+)/g)].map(m => m[1]),
  ).size
  if (listed === expectedProjects) pass(`${listed} case studies listed`)
  else
    fail(
      `${listed} case studies listed, the repo has ${expectedProjects}`,
      'run: npm run llms:build',
    )
}

// ── 4. the machine-readable basics ──────────────────────────────────────────
console.log('\n4. robots, sitemap, IndexNow')
const robots = await get('/robots.txt')
if (!robots.ok) fail(`robots.txt returned ${robots.status || robots.error}`)
else if (!/^\s*Sitemap:/m.test(robots.body)) fail('robots.txt does not declare a Sitemap')
else pass('robots.txt declares the sitemap')

const expectedUrls = (readFileSync(join(ROOT, 'public/sitemap.xml'), 'utf8').match(/<loc>/g) ?? [])
  .length
const sitemap = await get('/sitemap.xml')
if (!sitemap.ok) {
  fail(`sitemap.xml returned ${sitemap.status || sitemap.error}`)
} else {
  const live = (sitemap.body.match(/<loc>/g) ?? []).length
  if (live === expectedUrls) pass(`sitemap.xml — ${live} URLs, same as the repo`)
  else fail(`sitemap.xml has ${live} URLs, the repo has ${expectedUrls}`, 'the deploy is behind')
}

const key = await get('/indexnow-key.txt')
if (!key.ok) fail(`indexnow-key.txt returned ${key.status || key.error}`)
else if (!/^[a-f0-9]{32,}$/i.test(key.body.trim())) fail('indexnow-key.txt is not a valid key')
else pass('IndexNow key reachable')

// ── verdict ─────────────────────────────────────────────────────────────────
console.log('')
if (failures === 0) {
  console.log(`${GREEN}Everything passed.${RESET}\n`)
} else {
  console.log(`${RED}${failures} check${failures > 1 ? 's' : ''} failed.${RESET}`)
  console.log(`${DIM}Panels are the other half: Search Console → Pages and Performance,`)
  console.log(`Bing Webmaster → IndexNow. Those move in days, not minutes.${RESET}\n`)
  process.exit(1)
}
