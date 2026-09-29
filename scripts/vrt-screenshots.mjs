// Visual-regression screenshot harness for the design-system refactor.
// Usage: node scripts/vrt-screenshots.mjs <outDir> [baseUrl]
// Captures every route at multiple widths with animations frozen.
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const outDir = process.argv[2] || 'vrt/baseline'
const baseUrl = process.argv[3] || 'http://localhost:5173'

const ROUTES = [
  ['home', '/it/home'],
  ['match', '/it/match'],
  ['art', '/it/art'],
  ['queer', '/it/queer'],
  ['contemporary', '/it/contemporary'],
  ['allarme-regio', '/it/allarme-regio'],
  ['design-system', '/it/design-system'],
  ['privacy', '/it/privacy'],
  ['cookie-policy', '/it/cookie-policy'],
  ['project-2', '/it/project/2'],
  ['project-3', '/it/project/3'],
  ['project-13', '/it/project/13'],
  ['manifesto', '/it/manifesto'],
  ['services', '/it/services'],
  ['about', '/it/about'],
  ['not-found', '/it/this-route-does-not-exist'],
].filter(([name]) => !process.env.VRT_ONLY || process.env.VRT_ONLY.split(',').includes(name))
const WIDTHS = [360, 375, 480, 640, 768, 1024, 1440]

const FREEZE_CSS = `
  *, *::before, *::after {
    animation-play-state: paused !important;
    animation-delay: 0s !important;
    transition-duration: 0s !important;
    transition-delay: 0s !important;
    caret-color: transparent !important;
  }
`

mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--force-device-scale-factor=1'],
})

for (const width of WIDTHS) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  for (const [name, route] of ROUTES) {
    try {
      await page.goto(baseUrl + route, { waitUntil: 'networkidle', timeout: 30000 })
    } catch {
      await page.waitForTimeout(2000)
    }
    // Trigger scroll-based reveals to their final state, then return to top.
    await page.evaluate(async () => {
      const step = window.innerHeight / 2
      for (let y = 0; y <= document.body.scrollHeight; y += step) {
        window.scrollTo(0, y)
        await new Promise(r => setTimeout(r, 120))
      }
      window.scrollTo(0, 0)
      await new Promise(r => setTimeout(r, 400))
    })
    await page.addStyleTag({ content: FREEZE_CSS })
    await page.waitForTimeout(600)
    const path = `${outDir}/${name}_w${width}.png`
    try {
      await page.screenshot({ path, fullPage: true, animations: 'disabled', timeout: 20000 })
    } catch {
      // Fall back to viewport-only capture (e.g. extremely tall pages or live canvases).
      await page.screenshot({ path, animations: 'allow', timeout: 20000 }).catch(() => {
        console.log(`\nSKIPPED ${name}_w${width}`)
      })
    }
    process.stdout.write(`${name}_w${width} `)
  }
  await context.close()
  console.log()
}
await browser.close()
console.log(`\nDone -> ${outDir}`)
