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

  it('renders the ten moments in the order they happened', () => {
    const { container } = renderAbout()
    const cards = container.querySelectorAll('.about-card')
    expect(cards).toHaveLength(10)
    expect(cards[0]).toHaveTextContent('Technical high school, IT')
    // The three employers are named, not summarised into one entry.
    expect(cards[1]).toHaveTextContent('diErre Software')
    expect(cards[2]).toHaveTextContent('Neosyn')
    expect(cards[3]).toHaveTextContent('Corley')
    expect(cards[cards.length - 1]).toHaveTextContent('Emotional design')
  })

  it('marks only the last moment as the present one', () => {
    const { container } = renderAbout()
    const current = container.querySelectorAll('.about-card[data-current="true"]')
    expect(current).toHaveLength(1)
    expect(current[0]).toBe(container.querySelectorAll('.about-card')[9])
  })

  it('gives the rail one dot per moment', () => {
    const { container } = renderAbout()
    expect(container.querySelectorAll('.about-dot')).toHaveLength(10)
    // Exactly one is current, and it starts on the first card.
    const active = container.querySelectorAll('.about-dot[aria-current]')
    expect(active).toHaveLength(1)
    expect(active[0]).toBe(container.querySelectorAll('.about-dot')[0])
  })

  // Every key must resolve: t() falls back to the key itself, so a typo ships
  // the raw "about.moments.3.body" string straight to the page.
  it.each(['en' as const, 'it' as const, 'dk' as const])(
    'has no unresolved i18n keys in %s',
    lang => {
      const { container } = renderAbout(lang)
      expect(container.textContent).not.toMatch(/about\.(moments|hero|intro|outro|cta)\./)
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
