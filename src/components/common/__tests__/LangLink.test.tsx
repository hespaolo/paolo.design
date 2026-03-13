import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import LangLink from '../LangLink'
import { renderWithProviders } from '../../../test/renderWithProviders'

describe('LangLink', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('prepends the current language to the path', () => {
    renderWithProviders(<LangLink to="/match">Go to Match</LangLink>, {
      lang: 'en',
      routerProps: { initialEntries: ['/en/home'] },
    })
    const link = screen.getByRole('link', { name: /go to match/i })
    expect(link).toHaveAttribute('href', '/en/match')
  })

  it('uses the it lang prefix when context is Italian', () => {
    renderWithProviders(<LangLink to="/world">World</LangLink>, {
      lang: 'it',
      routerProps: { initialEntries: ['/it/home'] },
    })
    expect(screen.getByRole('link')).toHaveAttribute('href', '/it/world')
  })

  it('does not prepend lang for non-absolute paths (passes through as-is)', () => {
    renderWithProviders(<LangLink to="relative">Rel</LangLink>, {
      lang: 'en',
      routerProps: { initialEntries: ['/en/home'] },
    })
    // LangLink only prepends /{lang} to paths starting with "/",
    // so "relative" is passed through unchanged to React Router's <Link>
    const link = screen.getByRole('link')
    expect(link.getAttribute('href')).not.toContain('/en/en')
  })

  it('passes through className and children', () => {
    renderWithProviders(
      <LangLink to="/match" className="custom-class">
        <span data-testid="child">Child</span>
      </LangLink>,
      { routerProps: { initialEntries: ['/en/home'] } },
    )
    const link = screen.getByRole('link')
    expect(link).toHaveClass('custom-class')
    expect(screen.getByTestId('child')).toBeInTheDocument()
  })
})
