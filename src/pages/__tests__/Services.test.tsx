import { describe, it, expect, beforeEach } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Services from '../Services'
import { renderWithProviders } from '../../test/renderWithProviders'

function renderServices(lang: 'en' | 'it' | 'dk' = 'en') {
  return renderWithProviders(<Services />, {
    lang,
    routerProps: { initialEntries: [`/${lang}/services`] },
  })
}

describe('Services', () => {
  // I18nProvider persists the language to localStorage on mount and reads it
  // back ahead of defaultLang, so without this the second language test would
  // still render in the first one's language.
  beforeEach(() => {
    localStorage.clear()
  })

  // Each name and price appears twice: once in the tier switcher, once on the card.
  it('renders the three package names', () => {
    renderServices()
    for (const name of ['Branding', 'Simple site', 'Advanced website']) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0)
    }
  })

  // The i18n parity test compares key *sets*, not values: "da 2.500 €" in Italian
  // next to "from €25,000" in English would pass every other check in the suite.
  // A wrong figure in one language is a commercial bug, so it gets its own test.
  it.each([
    ['en' as const, ['from €1,500', 'from €2,500', 'from €5,000']],
    ['it' as const, ['da 1.500 €', 'da 2.500 €', 'da 5.000 €']],
    ['dk' as const, ['fra 1.500 €', 'fra 2.500 €', 'fra 5.000 €']],
  ])('shows the right prices in %s', (lang, prices) => {
    const { container } = renderServices(lang)
    const onCards = [...container.querySelectorAll('.services-card-price')].map(e =>
      e.textContent?.trim(),
    )
    expect(onCards).toEqual(prices)
  })

  it('renders three cards, exactly one of them featured', () => {
    const { container } = renderServices()
    expect(container.querySelectorAll('.services-card')).toHaveLength(3)
    expect(container.querySelectorAll('.services-card--featured')).toHaveLength(1)
  })

  it('renders every disclosure closed by default', () => {
    const { container } = renderServices()
    const details = container.querySelectorAll('details')
    // 3 per-card + 6 terms + 4 glossary
    expect(details).toHaveLength(13)
    expect([...details].every(d => !(d as HTMLDetailsElement).open)).toBe(true)
  })

  // The whole reason for choosing native <details> over a framer-motion accordion:
  // the commercial terms must be in the DOM for the prerender and for the AI
  // crawlers robots.txt explicitly allows, even while visually collapsed.
  it('keeps collapsed copy in the DOM', () => {
    const { container } = renderServices()
    expect(container.querySelector('details')?.open).toBe(false)
    expect(screen.getByText(/new features, new pages or new sections/i)).toBeInTheDocument()
    // a line that lives only inside a collapsed <details>, not in the visible summary
    expect(screen.getByText(/No work starts before the first payment/i)).toBeInTheDocument()
  })

  it('switches package with the tier tabs', async () => {
    const user = userEvent.setup()
    const { container } = renderServices()
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(3)
    // the middle tier is the one preselected
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true')

    await user.click(tabs[2])
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false')
    expect(container.querySelectorAll('.services-card[data-active="true"]')).toHaveLength(1)
  })

  // The add-on has to move the number, otherwise it is just another paragraph.
  it('the upsell switch changes the price on that card only', async () => {
    const user = userEvent.setup()
    const { container } = renderServices()
    const card = container.querySelector('.services-card[data-active="true"]') as HTMLElement
    const price = card.querySelector('.services-card-price') as HTMLElement

    expect(price).toHaveTextContent('from €2,500')
    await user.click(within(card).getByRole('checkbox'))
    expect(price).toHaveTextContent('from €3,000')

    // the branding card, which has its own upsell, is untouched
    const branding = container.querySelectorAll('.services-card-price')[0]
    expect(branding).toHaveTextContent('from €1,500')
  })

  it('links each package to the case study that proves it', () => {
    const { container } = renderServices()
    const hrefs = [...container.querySelectorAll('a[href]')].map(a => a.getAttribute('href'))
    expect(hrefs).toEqual(
      expect.arrayContaining(['/en/project/11', '/en/project/15', '/en/project/17']),
    )
    // and each one shows the project's cover, not just a text link
    expect(container.querySelectorAll('.services-proof-img')).toHaveLength(3)
  })

  it('gives every package a mailto CTA prefilled with its own subject', () => {
    const { container } = renderServices()
    const mailtos = [...container.querySelectorAll('a[href^="mailto:"]')]
      .map(a => a.getAttribute('href') ?? '')
      .filter(href => href.includes('body='))
    expect(mailtos).toHaveLength(3)
    expect(mailtos[0]).toContain(encodeURIComponent('Branding'))
    // real newlines in the i18n body, percent-encoded once
    expect(mailtos[0]).toContain('%0A')
    expect(mailtos[0]).not.toContain('%250A')
    // mailto params are percent-encoded, never form-encoded: a "+" here shows up
    // as a literal plus in the mail client's subject line.
    expect(mailtos[0]).not.toContain('+')
    expect(mailtos[0]).toContain('%20')
  })
})
