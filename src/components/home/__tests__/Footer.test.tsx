import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import Footer from '../Footer'
import { renderWithProviders } from '../../../test/renderWithProviders'

// The VAT number has to be on the home page of a VAT-registered site (DPR
// 633/72, art. 35), and the footer is where every page carries it.
describe('Footer', () => {
  // The provider stores the chosen language; without this the first test's
  // language would win in the ones after it.
  beforeEach(() => localStorage.clear())

  it.each([
    ['it', 'P.IVA 13496670012'],
    ['en', 'VAT IT13496670012'],
    ['dk', 'Momsnr. IT13496670012'],
  ] as const)('shows the VAT number in %s', (lang, text) => {
    renderWithProviders(<Footer />, { lang, routerProps: { initialEntries: [`/${lang}/home`] } })
    expect(screen.getByText(text)).toBeInTheDocument()
  })
})
