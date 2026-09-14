import { describe, it, expect } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ProjectsSection from '../ProjectsSection'
import { renderWithProviders } from '../../../test/renderWithProviders'
import matchItems from '../../../data/matchItems.json'

// Every item with a case study page: ProjectPage redirects the rest home.
const caseStudies = matchItems.filter(item => item.showInHome)

const renderSection = () =>
  renderWithProviders(<ProjectsSection />, { routerProps: { initialEntries: ['/en/home'] } })

const projectHrefs = () =>
  [...document.querySelectorAll('a[href*="/project/"]')].map(a => a.getAttribute('href'))

describe('ProjectsSection', () => {
  // The prerendered home is the only page that links to every case study. When
  // the second tab only existed after a click, eight of them had no inbound
  // link anywhere on the site.
  it('links to every case study before any tab is touched', () => {
    renderSection()
    expect(projectHrefs().sort()).toEqual(caseStudies.map(p => `/en/project/${p.id}`).sort())
  })

  it('keeps the unselected panel in the DOM but hidden', () => {
    renderSection()
    expect(document.getElementById('projects-view-websites')).not.toHaveAttribute('hidden')
    expect(document.getElementById('projects-view-other')).toHaveAttribute('hidden')
  })

  it('swaps the panels when the other tab is chosen', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.click(screen.getByRole('tab', { name: /other|everything/i }))
    await waitFor(() =>
      expect(document.getElementById('projects-view-other')).not.toHaveAttribute('hidden'),
    )
    expect(document.getElementById('projects-view-websites')).toHaveAttribute('hidden')
    // Still sixteen links: switching tabs hides one panel, it does not unmount it.
    expect(projectHrefs()).toHaveLength(caseStudies.length)
  })
})
