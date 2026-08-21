import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import About from '../About'
import { renderWithProviders } from '../../test/renderWithProviders'

function renderAbout(lang: 'en' | 'it' | 'dk' = 'en') {
  return renderWithProviders(<About />, {
    lang,
    routerProps: { initialEntries: [`/${lang}/about`] },
  })
}

describe('About', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders the ten timeline steps in order', () => {
    const { container } = renderAbout()
    const steps = container.querySelectorAll('.about-step')
    expect(steps).toHaveLength(10)
    expect(steps[0]).toHaveTextContent('Technical high school, IT')
    // The three employers used to be one summary entry; they are named now.
    expect(steps[1]).toHaveTextContent('diErre Software')
    expect(steps[2]).toHaveTextContent('Neosyn')
    expect(steps[3]).toHaveTextContent('Corley')
    expect(steps[steps.length - 1]).toHaveTextContent('Storytelling and emotional design')
  })

  it('marks only the last step as the current one', () => {
    const { container } = renderAbout()
    const current = container.querySelectorAll('.about-step[data-current="true"]')
    expect(current).toHaveLength(1)
    expect(current[0]).toBe(container.querySelectorAll('.about-step')[9])
  })

  // Every timeline key must resolve: t() falls back to the key itself, so a typo
  // ships the raw "about.timeline.3.body" string straight to the page.
  it.each(['en' as const, 'it' as const, 'dk' as const])(
    'has no unresolved i18n keys in %s',
    lang => {
      const { container } = renderAbout(lang)
      expect(container.textContent).not.toMatch(/about\.(timeline|hero|now|cta)\./)
    },
  )

  it('closes on the two calls to action', () => {
    const { container } = renderAbout()
    const cta = container.querySelector('.about-cta') as HTMLElement
    const hrefs = [...cta.querySelectorAll('a')].map(a => a.getAttribute('href'))
    expect(hrefs).toContain('/en/services')
    expect(hrefs.some(h => h?.startsWith('mailto:'))).toBe(true)
  })

  it('renders a single h1', () => {
    renderAbout()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })
})
