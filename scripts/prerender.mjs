#!/usr/bin/env node
/**
 * Post-build prerender: walks every (lang, route) the React app exposes,
 * loads it in headless Chromium, waits for react-helmet-async to flush, and
 * writes a static HTML file the host can serve directly.
 *
 * Why this matters: most AI crawlers (and some search bots) do not execute
 * JavaScript. Without these files they would see `<div id="root"></div>` and
 * nothing else. With them, every route ships a real <title>, <meta>, og tags
 * and JSON-LD baked into the HTML — visible to GPTBot, ClaudeBot, Perplexity,
 * Google, Bing, link previewers, etc.
 *
 * Output: dist/{lang}/{route}/index.html for each prerendered URL.
 * Vercel resolves filesystem before rewrites, so these take priority over
 * the SPA fallback automatically.
 */
import http from 'node:http'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')

const LANGS = ['en', 'it', 'dk']
const STATIC_ROUTES = [
  'home',
  'match',
  'art',
  'allarme-regio',
  'contemporary',
  'queer',
  'manifesto',
  'services',
  'about',
  /* 'contact' is left out while CONTACT_FORM_ENABLED (src/config/contact.ts) is
     false, so /:lang/contact is a real 404 instead of a prerendered form. Put it
     back here with the flag: noindex, but prerendered, because it is where the
     paid traffic will land and a landing that paints on the first response is
     the cheapest Quality Score point on offer. */
  'thank-you',
  'design-system',
  'privacy',
  'cookie-policy',
]

/* The case studies are the actual portfolio, and they were the one part of the
   site a JS-less crawler never saw: /:lang/project/:id fell through to the SPA
   shell, so GPTBot, ClaudeBot and every link previewer got `<div id="root">`.
   The ids come from the generated project data, so adding a markdown file under
   content/projects/ is enough — nothing here needs touching. */
const projectItems = JSON.parse(
  await fs.readFile(path.join(ROOT, 'src/data/matchItems.json'), 'utf8'),
)
// `showInHome: false` is the same flag ProjectPage guards on: those ids redirect
// to /home rather than rendering a page, so there is nothing to capture and the
// prerender would just sit waiting for a <Seo> that never mounts.
const PROJECT_ROUTES = projectItems
  .filter(item => item.showInHome)
  .map(item => `project/${item.id}`)

const ROUTES = [...STATIC_ROUTES, ...PROJECT_ROUTES]

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
}

function startStaticServer(rootDir) {
  return new Promise(resolve => {
    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url, 'http://localhost')
        let filePath = path.join(rootDir, decodeURIComponent(url.pathname))
        // SPA fallback: any path that does not resolve to an existing file
        // serves index.html so React Router can hydrate it.
        try {
          const stat = await fs.stat(filePath)
          if (stat.isDirectory()) filePath = path.join(filePath, 'index.html')
        } catch {
          filePath = path.join(rootDir, 'index.html')
        }
        const ext = path.extname(filePath).toLowerCase()
        const data = await fs.readFile(filePath)
        res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' })
        res.end(data)
      } catch (err) {
        res.writeHead(500)
        res.end(String(err))
      }
    })
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      resolve({ server, port })
    })
  })
}

async function prerenderOne(browser, baseUrl, lang, route) {
  const url = `${baseUrl}/${lang}/${route}?prerender=1`
  const ctx = await browser.newContext()
  const page = await ctx.newPage()

  // Silence noisy WebGL errors in headless — we only care about <head> + DOM text.
  page.on('pageerror', () => {})
  page.on('console', () => {})

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    // Wait for the active route's <Seo> to mount and Helmet to flush.
    // Lazy-loaded chunks (DesignSystem, NotFound, legal pages) only mount
    // after their JS arrives, so this is more reliable than a fixed timeout.
    await page.waitForFunction(
      () => document.documentElement.getAttribute('data-seo-applied') === 'true',
      null,
      { timeout: 20_000 },
    )
    // Tiny grace period for any deferred head mutations.
    await page.waitForTimeout(100)

    const html = await page.evaluate(() => {
      // Strip the static fallback head tags that Helmet has now overridden.
      // They live in index.html with data-static-default so unprerendered URLs
      // still get sane defaults, but per-route HTML doesn't carry duplicates.
      document.querySelectorAll('head [data-static-default]').forEach(el => el.remove())
      // Drop the modulepreload for the three.js chunk. Mounting the sphere is
      // deferred to idle (useDeferredMount), but the prerender run mounts it and
      // __vitePreload bakes an eager <link modulepreload> into the captured HTML
      // — which would pull ~1.2MB of three.js back onto the critical path in real
      // browsers. The runtime re-adds the preload only when the sphere actually
      // mounts (post-paint), which is the whole point.
      document.querySelectorAll('head link[rel="modulepreload"]').forEach(el => {
        if (/\/assets\/three-/.test(el.getAttribute('href') || '')) el.remove()
      })
      // Every lazy route's stylesheet ends up in the captured <head>: the idle
      // prefetch in App.tsx imports all page chunks during the prerender run
      // and Vite injects a <link rel="stylesheet"> for each. Shipped as is they
      // are render-blocking on every page (about 1.3s on a throttled phone for
      // eleven files the page does not use). Keep the entry sheet and any sheet
      // with at least one rule that matches this document; drop the rest. The
      // runtime adds a dropped sheet back the moment its chunk is imported
      // (__vitePreload checks for the link before it runs the chunk).
      const matchesDocument = rule => {
        if (rule instanceof CSSStyleRule) {
          try {
            return !!document.querySelector(rule.selectorText)
          } catch {
            return false
          }
        }
        return rule.cssRules ? Array.from(rule.cssRules).some(matchesDocument) : false
      }
      const sheetIsUsed = sheet => {
        try {
          return Array.from(sheet.cssRules).some(matchesDocument)
        } catch {
          return true // unreadable: keep it
        }
      }
      document.querySelectorAll('head link[rel="stylesheet"]').forEach(link => {
        const href = link.getAttribute('href') || ''
        if (!/\/assets\//.test(href) || /\/assets\/index-/.test(href)) return
        if (link.sheet && !sheetIsUsed(link.sheet)) link.remove()
      })
      return '<!doctype html>\n' + document.documentElement.outerHTML
    })
    const outDir = path.join(DIST, lang, route)
    await fs.mkdir(outDir, { recursive: true })
    await fs.writeFile(path.join(outDir, 'index.html'), html, 'utf-8')
    return { ok: true, url }
  } catch (err) {
    return { ok: false, url, error: err?.message ?? String(err) }
  } finally {
    await ctx.close()
  }
}

/* Render serves dist/404.html, with a 404 status, for any path that matches no
   file. Without it an unknown URL gets the host's bare "Not Found" text.

   The file is a copy of the SPA shell rather than a prerendered page, on
   purpose: the shell boots the router, which reads the language off the URL, so
   a bad link under /dk/ shows the Danish NotFound. A prerendered 404 would be
   frozen in one language. Nothing is lost by having no content in the HTML,
   because a 404 is not indexed anyway — but the robots tag is flipped to
   noindex here, since the shell's default says index and a 404 should never
   invite one.

   Written before Chromium is launched so that a machine without the browser
   still ships a working 404. */
async function write404() {
  const shell = await fs.readFile(path.join(DIST, 'index.html'), 'utf8')
  const noindexed = shell.replace(
    /(<meta\s+data-static-default\s+name="robots"\s+content=")[^"]*(")/,
    '$1noindex, follow$2',
  )
  if (noindexed === shell) {
    console.warn('[prerender] ⚠️  could not flip the robots tag in 404.html — check index.html')
  }
  await fs.writeFile(path.join(DIST, '404.html'), noindexed, 'utf8')
  console.log('[prerender] wrote dist/404.html')
}

async function main() {
  const t0 = Date.now()
  await write404()
  console.log('[prerender] starting static server on dist/…')
  const { server, port } = await startStaticServer(DIST)
  const baseUrl = `http://127.0.0.1:${port}`

  console.log('[prerender] launching headless Chromium…')
  let browser
  try {
    browser = await chromium.launch({ args: ['--disable-gpu', '--no-sandbox'] })
  } catch (err) {
    // No Chromium binary (e.g. `npx playwright install chromium` not run) or it
    // can't start. Don't block the deploy — ship the app with static-default
    // <head> tags rather than freezing the site on an older build.
    server.close()
    console.error(
      `\n[prerender] ⚠️  could not launch Chromium — skipping prerender.\n` +
        `  Routes will serve static-default meta until this is fixed.\n` +
        `  Ensure the build runs: npx playwright install --with-deps chromium\n` +
        `  Cause: ${err?.message ?? err}`,
    )
    return
  }

  const matrix = []
  for (const lang of LANGS) {
    for (const route of ROUTES) matrix.push({ lang, route })
  }

  console.log(`[prerender] generating ${matrix.length} pages…`)
  const concurrency = 3
  const results = []
  for (let i = 0; i < matrix.length; i += concurrency) {
    const batch = matrix.slice(i, i + concurrency)
    const out = await Promise.all(
      batch.map(({ lang, route }) => prerenderOne(browser, baseUrl, lang, route)),
    )
    results.push(...out)
    out.forEach(r => {
      const status = r.ok ? 'OK ' : 'ERR'
      console.log(`  [${status}] ${r.url}${r.error ? '  — ' + r.error : ''}`)
    })
  }

  await browser.close()
  server.close()

  const failed = results.filter(r => !r.ok)
  const ms = Date.now() - t0
  if (failed.length) {
    // Warn loudly but don't fail the build: a few flaky routes shouldn't block
    // the whole site from deploying. The successful routes still ship real meta.
    console.error(
      `\n[prerender] ⚠️  ${failed.length}/${results.length} pages failed in ${ms}ms ` +
        `(deploy continues; failed routes fall back to static-default meta)`,
    )
  } else {
    console.log(`\n[prerender] all ${results.length} pages OK in ${ms}ms`)
  }
}

main().catch(err => {
  // Never block the deploy on a prerender crash — log it prominently and let
  // the build succeed with static-default meta instead of serving a stale build.
  console.error('[prerender] ⚠️  unexpected error, skipping prerender:', err)
})
