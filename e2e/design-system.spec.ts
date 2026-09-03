import { test, expect } from '@playwright/test'

/**
 * The pill guard.
 *
 * A percentage border-radius is a circle on a square and an ellipse on anything
 * else, and the token that carries it (`--dt-border-radius-circle`) sits one
 * letter away from the one that makes capsules (`--dt-border-radius-button`).
 * Picking the wrong one has shipped squashed buttons more than once, and it is
 * invisible in review: the CSS reads fine, only the rendered box is wrong.
 *
 * So this asserts the rendered box. Every visible control on every route: if it
 * is painted with a percentage radius, it has to be square.
 */
const ROUTES = [
  '/it/home',
  '/it/about',
  '/it/manifesto',
  '/it/services',
  '/it/project/3',
  '/it/art',
  '/it/match',
  '/it/queer',
  '/it/privacy',
]

const VIEWPORTS = [
  { width: 390, height: 844, label: 'mobile' },
  { width: 1440, height: 900, label: 'desktop' },
]

interface Offender {
  tag: string
  cls: string
  text: string
  width: number
  height: number
  radius: string
}

for (const viewport of VIEWPORTS) {
  test(`no squashed pills at ${viewport.label}`, async ({ page }) => {
    // Nine routes in one test, and three of them boot a WebGL scene: the default
    // 30s budget is for a test that checks one page.
    test.setTimeout(120_000)
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    await page.addInitScript(() => localStorage.setItem('cookie-consent', 'granted'))

    const offenders: Array<Offender & { route: string }> = []

    for (const route of ROUTES) {
      // networkidle, not a blind sleep: the 3D routes mount their controls after
      // the model lands, and the light pages should not pay for that wait.
      await page.goto(route, { waitUntil: 'networkidle' })
      await page.waitForTimeout(600)

      const found: Offender[] = await page.evaluate(() => {
        const bad: Offender[] = []
        for (const element of document.querySelectorAll('button, a[href]')) {
          const box = element.getBoundingClientRect()
          if (box.width < 8 || box.height < 8) continue
          const style = getComputedStyle(element)
          if (style.visibility === 'hidden' || style.opacity === '0') continue

          const radius = style.borderRadius
          // Only percentages can squash: a px radius clamps to the short side.
          const percentages = radius.match(/(\d+(?:\.\d+)?)%/g)
          if (!percentages) continue
          if (percentages.every(value => parseFloat(value) < 25)) continue

          const ratio = box.width / box.height
          if (ratio > 0.75 && ratio < 1.34) continue

          bad.push({
            tag: element.tagName.toLowerCase(),
            cls: element.className.toString().slice(0, 60),
            text: (element.textContent || '').trim().slice(0, 40),
            width: Math.round(box.width),
            height: Math.round(box.height),
            radius,
          })
        }
        return bad
      })

      offenders.push(...found.map(item => ({ ...item, route })))
    }

    expect(
      offenders,
      `Controls painted with a percentage radius on a box that is not square:\n${offenders
        .map(
          o =>
            `  ${o.route} ${o.tag}.${o.cls} ${o.width}x${o.height} radius ${o.radius} "${o.text}"`,
        )
        .join('\n')}`,
    ).toEqual([])
  })
}
