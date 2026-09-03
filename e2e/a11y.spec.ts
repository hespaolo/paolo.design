import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const PAGES = [
  '/en/home',
  '/en/match',
  '/en/services',
  '/en/about',
  '/en/manifesto',
  '/en/queer',
  '/en/contemporary',
  '/en/allarme-regio',
  '/en/design-system',
  '/en/project/3',
]

// Structural rules axe files as "moderate", which the serious/critical gate
// above lets through. Each of these shipped at least once: a second <main>
// inside the app shell's, an <h3> straight under the <h1>, a canvas layer
// outside every landmark, a nameless button.
const STRUCTURAL_RULES = [
  'landmark-no-duplicate-main',
  'landmark-main-is-top-level',
  'landmark-contentinfo-is-top-level',
  'heading-order',
  'region',
  'button-name',
  'target-size',
]

for (const path of PAGES) {
  test(`axe: no serious/critical violations on ${path}`, async ({ page }) => {
    await page.goto(path)
    await page.waitForTimeout(1500)
    const results = await new AxeBuilder({ page })
      .disableRules(['color-contrast']) // gradient/glass backgrounds give false positives; key token verified manually
      .analyze()
    const severe = results.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
    expect(
      severe.map(
        v =>
          `${v.id}: ${v.nodes
            .map(n => n.target)
            .slice(0, 3)
            .join(' | ')}`,
      ),
    ).toEqual([])
  })
}

for (const path of PAGES) {
  test(`axe: no structural violations on ${path}`, async ({ page }) => {
    await page.goto(path)
    await page.waitForTimeout(1500)
    const results = await new AxeBuilder({ page }).withRules(STRUCTURAL_RULES).analyze()
    expect(
      results.violations.map(
        v =>
          `${v.id}: ${v.nodes
            .map(n => n.target)
            .slice(0, 3)
            .join(' | ')}`,
      ),
    ).toEqual([])
  })
}

test('exactly one main landmark and a working skip link', async ({ page }) => {
  await page.goto('/en/home')
  await expect(page.locator('main')).toHaveCount(1)
  // Skip link is the first Tab stop and moves focus to #main
  await page.keyboard.press('Tab')
  const focused = page.locator(':focus')
  await expect(focused).toHaveClass(/skip-link/)
})

test('route change is announced via the live region', async ({ page }) => {
  await page.goto('/en/home')
  await page.waitForTimeout(800)
  await page.evaluate(() => (document.querySelector('.ws-panel') as HTMLElement | null)?.click())
  await page.goto('/en/project/3')
  await page.waitForTimeout(1200)
  // .sr-only narrows past the cookie banner, which is also aria-live=polite
  const live = page.locator('.sr-only[aria-live="polite"]')
  await expect(live).toContainText(/NOBS/i)
})

test('project lightbox traps focus and restores it on close', async ({ page }) => {
  await page.goto('/en/project/3')
  await page.waitForTimeout(1200)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(800)
  const firstShot = page.locator('.pp-shot').first()
  await firstShot.click()
  const dialog = page.locator('.pp-lightbox')
  await expect(dialog).toBeVisible()
  // focus lands inside the dialog
  await expect(dialog.locator(':focus')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  // focus restored to the trigger
  await expect(page.locator(':focus')).toHaveClass(/pp-shot/)
})

/* Tap targets.

   The floor is 44px, the value in --dt-size-button-sm. Controls that are
   visually smaller carry the `.tap-44` utility, which grows the tappable area
   with a centred pseudo-element and leaves the layout alone — so the measured
   box here is the union of the element's own rect and its ::after.

   This guards a fix, not a feature: the menu button shipped at 100x22 and the
   three language chips at 22x24, and nobody noticed until they were hard to
   press on a real phone. Inline links inside running text are excluded on
   purpose — WCAG 2.5.8 exempts them, and padding them out would break the
   sentence they live in. */
const TAP_FLOOR = 44

for (const path of ['/it/home', '/it/services', '/it/about']) {
  test(`tap targets are at least ${TAP_FLOOR}px tall on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(path)
    await page.waitForTimeout(1800)

    const tooSmall = await page.evaluate(floor => {
      const controls = 'button, [role="button"], .language-option, .menu-overlay-link'
      const out: string[] = []
      for (const el of document.querySelectorAll<HTMLElement>(controls)) {
        // offset*, not getBoundingClientRect: sections carry a scroll-driven
        // scale, and a rect measured while an ancestor sits at scale(0.95)
        // reports a 44px button as 42 and fails for no reason.
        if (el.offsetWidth === 0 || el.offsetHeight === 0) continue
        const after = getComputedStyle(el, '::after')
        const height = Math.max(el.offsetHeight, parseFloat(after.minHeight) || 0)
        const width = Math.max(el.offsetWidth, parseFloat(after.minWidth) || 0)
        // 24px is the WCAG 2.5.8 AA floor for width when neighbours are spaced;
        // height has no such exemption here, everything must clear 44.
        if (height < floor || width < 24) {
          const name = (el.getAttribute('aria-label') || el.textContent || el.tagName).trim()
          out.push(
            `${el.className || el.tagName} "${name.slice(0, 30)}" ${Math.round(width)}x${Math.round(height)}`,
          )
        }
      }
      return [...new Set(out)]
    }, TAP_FLOOR)

    expect(tooSmall).toEqual([])
  })
}
