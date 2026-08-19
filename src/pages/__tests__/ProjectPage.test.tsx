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
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('NOBS: 6 months as UI/UX Designer')
    // Authored step titles from i18n — not the old derived "The project / The outcome" trio.
    expect(screen.getByText('The context')).toBeInTheDocument()
    expect(screen.getByText('Chapter 1: the kiosk')).toBeInTheDocument()
    expect(screen.getByText('Chapter 3: NOBS inside club One')).toBeInTheDocument()
  })

  it('renders rich-text markers as elements, not literal asterisks', () => {
    renderProject('/en/project/3')
    // description: "…internship at **NOBS Tattoo Club** in Turin…"
    const bold = screen.getByText('NOBS Tattoo Club', { selector: 'strong' })
    expect(bold.tagName).toBe('STRONG')
    expect(document.body.textContent).not.toContain('**')
  })

  it('shows the full gallery set and a next-project link', () => {
    renderProject('/en/project/3')
    // 10 images for id 3 (kiosk + absorbed 3D thanks) → all in the gallery strip.
    expect(screen.getAllByRole('button', { name: /NOBS: 6 months as UI\/UX Designer \d/ })).toHaveLength(10)
    // Next after 3 in the case-study order is 16 (paolo.design).
    expect(screen.getByText('Next project')).toBeInTheDocument()
    expect(screen.getByText('paolo.design')).toBeInTheDocument()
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
