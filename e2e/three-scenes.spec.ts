import { test, expect } from '@playwright/test'

/** The page's own 3D scene. The home page also carries a decorative WebGL word
 *  in the tagline, and `canvas` alone would sometimes grab that one first,
 *  depending on which mounted before the lazy scene chunk landed. */
const MAIN_SCENE = 'canvas:not(.tagline-3d-canvas)'

test.describe('Three.js Scenes', () => {
  test('Home page renders a canvas element for the 3D scene', async ({ page }) => {
    await page.goto('/en/home')
    // With SwiftShader enabled, the Canvas should render
    await expect(page.locator(MAIN_SCENE).first()).toBeVisible({ timeout: 10_000 })
  })

  test('Art page renders a canvas element for the 3D room', async ({ page }) => {
    await page.goto('/en/art')
    await expect(page.locator(MAIN_SCENE).first()).toBeVisible({ timeout: 15_000 })
  })

  test('Contemporary page renders a canvas element for the 3D scene', async ({ page }) => {
    await page.goto('/en/contemporary')
    await expect(page.locator(MAIN_SCENE).first()).toBeVisible({ timeout: 10_000 })
  })
})

test.describe('WebGL context-loss recovery', () => {
  test('context restored by the browser keeps the same canvas (no remount)', async ({ page }) => {
    await page.goto('/en/home')
    const canvas = page.locator(MAIN_SCENE).first()
    await expect(canvas).toBeVisible({ timeout: 10_000 })
    await canvas.evaluate((el: HTMLCanvasElement) => {
      el.dataset.gen = '1'
      const gl = el.getContext('webgl2') ?? el.getContext('webgl')
      const ext = gl?.getExtension('WEBGL_lose_context')
      ext?.loseContext()
      setTimeout(() => ext?.restoreContext(), 500)
    })
    // Wait past the 3s escalation window: restore happened first, so the
    // tagged canvas must still be there and no failure panel shown.
    await page.waitForTimeout(3500)
    await expect(page.locator('canvas[data-gen="1"]')).toHaveCount(1)
    await expect(page.getByText('The 3D scene took a break')).toHaveCount(0)
  })

  test('permanent context loss auto-remounts a fresh canvas', async ({ page }) => {
    await page.goto('/en/home')
    const canvas = page.locator(MAIN_SCENE).first()
    await expect(canvas).toBeVisible({ timeout: 10_000 })
    await canvas.evaluate((el: HTMLCanvasElement) => {
      el.dataset.gen = '1'
      const gl = el.getContext('webgl2') ?? el.getContext('webgl')
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    })
    /* After RESTORE_TIMEOUT_MS (3s, ThreeScene.tsx) the scene remounts: tagged
       canvas gone, new one up.

       15s, not 6. The budget was barely twice the app's own timer, and the
       remount has to re-init WebGL on SwiftShader — on a loaded machine that
       alone took 10.5s, so this test failed for being slow rather than wrong,
       which is the kind of red that teaches you to ignore reds. The assertion
       is unchanged: a scene that never comes back still fails it. */
    await expect(page.locator('canvas[data-gen="1"]')).toHaveCount(0, { timeout: 15_000 })
    await expect(page.locator(MAIN_SCENE).first()).toBeVisible({ timeout: 15_000 })
  })
})
