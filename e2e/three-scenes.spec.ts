import { test, expect } from '@playwright/test'

test.describe('Three.js Scenes', () => {
  test('Home page renders a canvas element for the 3D scene', async ({ page }) => {
    await page.goto('/en/home')
    // With SwiftShader enabled, the Canvas should render
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10_000 })
  })

  test('World page renders a canvas element for the 3D room', async ({ page }) => {
    await page.goto('/en/world')
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 15_000 })
  })

  test('Contemporary page renders a canvas element for the 3D scene', async ({ page }) => {
    await page.goto('/en/contemporary')
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10_000 })
  })
})
