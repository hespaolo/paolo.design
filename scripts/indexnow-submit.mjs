#!/usr/bin/env node
/**
 * Notifies IndexNow (Bing, Yandex, Naver, Seznam) of every URL in the sitemap.
 *
 *   node scripts/indexnow-submit.mjs           # submit, if allowed to run here
 *   node scripts/indexnow-submit.mjs --force   # submit anyway (local testing)
 *   node scripts/indexnow-submit.mjs --dry-run # print what would be sent
 *
 * Runs automatically as `postbuild`. Bing feeds the search inside ChatGPT, so a
 * ping here is the shortest path from "deployed" to "quotable by an assistant".
 *
 * It deliberately does nothing on a normal local build. IndexNow rates a host on
 * how truthful its submissions are, and a laptop rebuilding the site nine times
 * an hour would be claiming nine times an hour that all 69 URLs changed. The
 * guard is the RENDER env var, which Render sets on its own builders; --force
 * overrides it.
 *
 * The key is a public token by design: it lives in public/<key>.txt so the
 * search engines can fetch it and confirm the host really owns it. Nothing here
 * is a secret, which is why it is committed rather than kept in the env.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SITEMAP = join(ROOT, 'public/sitemap.xml')
const KEY_FILE = join(ROOT, 'public/indexnow-key.txt')

const HOST = 'www.paolo.design'
const ENDPOINT = 'https://api.indexnow.org/IndexNow'
// The API caps a single submission at 10,000 URLs; the site has 69. Batching is
// here only so a future article cluster cannot silently overflow it.
const BATCH_SIZE = 10000

const force = process.argv.includes('--force')
const dryRun = process.argv.includes('--dry-run')

if (!force && !dryRun && process.env.RENDER !== 'true') {
  console.log('IndexNow: skipped (not a deploy build — use --force to submit anyway)')
  process.exit(0)
}

const key = (() => {
  try {
    return readFileSync(KEY_FILE, 'utf8').trim()
  } catch {
    return ''
  }
})()

if (!/^[a-f0-9]{32,}$/i.test(key)) {
  console.warn(`IndexNow: no usable key in public/indexnow-key.txt — skipping submission`)
  process.exit(0)
}

const urls = [...readFileSync(SITEMAP, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
if (!urls.length) {
  console.warn('IndexNow: sitemap has no URLs — skipping submission')
  process.exit(0)
}

const offHost = urls.filter(u => !u.startsWith(`https://${HOST}/`))
if (offHost.length) {
  // IndexNow rejects the whole batch if one URL is on another host, so this
  // fails here with a readable message instead of a 422 from the API.
  throw new Error(`IndexNow: ${offHost.length} sitemap URLs are not on ${HOST}, e.g. ${offHost[0]}`)
}

if (dryRun) {
  console.log(`IndexNow: would submit ${urls.length} URLs as ${key.slice(0, 8)}…`)
  urls.slice(0, 5).forEach(u => console.log(`  ${u}`))
  if (urls.length > 5) console.log(`  … and ${urls.length - 5} more`)
  process.exit(0)
}

for (let i = 0; i < urls.length; i += BATCH_SIZE) {
  const batch = urls.slice(i, i + BATCH_SIZE)
  const body = {
    host: HOST,
    key,
    keyLocation: `https://${HOST}/indexnow-key.txt`,
    urlList: batch,
  }

  // A failed ping must never fail a deploy: the site is already live and
  // correct, this is only a nudge to recrawl it sooner.
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
    })
    // 200 accepted, 202 accepted but key still being validated.
    if (response.ok) {
      console.log(`IndexNow: submitted ${batch.length} URLs (HTTP ${response.status})`)
    } else {
      console.warn(
        `IndexNow: submission refused (HTTP ${response.status} ${response.statusText}) — ${await response.text()}`,
      )
    }
  } catch (error) {
    console.warn(`IndexNow: submission failed (${error.message}) — deploy continues`)
  }
}
