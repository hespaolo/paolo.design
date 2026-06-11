import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import { Routes, Route } from 'react-router-dom'
import ProjectPage from '../ProjectPage'
import { renderWithProviders } from '../../test/renderWithProviders'

// NOTE: the jsdom IntersectionObserver mock never fires, so `.reveal` elements
// stay at opacity 0 — assert DOM presence only, never visibility.
const renderProject = (path: string) =>
  renderWithProviders(
    <Routes>
      <Route path="/:lang/project/:id" element={<ProjectPage />} />
      <Route path="/home" element={<div data-testid="home-redirect" />} />
    </Routes>,
    { routerProps: { initialEntries: [path] } },
  )

describe('ProjectPage', () => {
  it('renders the authored narrative steps as chapters (id 3)', () => {
    renderProject('/en/project/3')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('NOBS TATTOO kiosk')
    // Authored step titles from i18n — not the old derived "The project / The outcome" trio.
    expect(screen.getByText('The starting point')).toBeInTheDocument()
    expect(screen.getByText('Co-design with Alice')).toBeInTheDocument()
    expect(screen.getByText('Near-zero-cost engineering')).toBeInTheDocument()
  })

  it('renders rich-text markers as elements, not literal asterisks', () => {
    renderProject('/en/project/3')
    // description: "A **touch-first** digital display…"
    const bold = screen.getByText('touch-first')
    expect(bold.tagName).toBe('STRONG')
    expect(document.body.textContent).not.toContain('**')
  })

  it('shows the full gallery set and a next-project link', () => {
    renderProject('/en/project/3')
    // 5 images for id 3 → all in the gallery strip.
    expect(screen.getAllByRole('button', { name: /NOBS TATTOO kiosk — \d/ })).toHaveLength(5)
    // Next after 3 in the case-study order is 8 (Nobs 3D THANKS).
    expect(screen.getByText('Next project')).toBeInTheDocument()
    expect(screen.getByText('Nobs 3D THANKS')).toBeInTheDocument()
  })

  it('renders no gallery for single-image projects (id 15)', () => {
    renderProject('/en/project/15')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Aurora')
    expect(screen.queryByText('Gallery')).not.toBeInTheDocument()
  })

  it.each(['1', '5', '999'])('redirects hidden/unknown project id %s to home', id => {
    renderProject(`/en/project/${id}`)
    expect(screen.getByTestId('home-redirect')).toBeInTheDocument()
  })
})
