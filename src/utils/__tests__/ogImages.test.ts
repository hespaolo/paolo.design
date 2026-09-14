import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import matchItems from '../../data/matchItems.json'
import { projectOgImage, SITE_ORIGIN } from '../seo'

// ProjectPage points og:image at public/og/project-<id>.jpg for every case
// study. A project added without running `npm run images:og` would ship a link
// preview that 404s, which platforms show as no image at all.
describe('case study link-preview images', () => {
  const caseStudies = matchItems.filter(item => item.showInHome)

  it.each(caseStudies.map(item => item.id))('project %i has its og image on disk', id => {
    const { url } = projectOgImage(id)
    const file = join(process.cwd(), 'public', url.replace(SITE_ORIGIN, ''))
    expect(existsSync(file), `missing ${file}: run npm run images:og`).toBe(true)
  })
})
