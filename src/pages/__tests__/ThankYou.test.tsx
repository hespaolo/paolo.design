import { describe, it, expect, beforeEach, vi } from 'vitest'
import { screen } from '@testing-library/react'
import ThankYou from '../ThankYou'
import { renderWithProviders } from '../../test/renderWithProviders'

const track = vi.fn()
vi.mock('../../utils/analytics', async () => {
  const actual =
    await vi.importActual<typeof import('../../utils/analytics')>('../../utils/analytics')
  return { ...actual, track: (...args: unknown[]) => track(...args) }
})

function renderThankYou(state: { fromForm?: boolean } | null = null, key?: string) {
  return renderWithProviders(<ThankYou />, {
    routerProps: { initialEntries: [{ pathname: '/en/thank-you', state, key }] },
  })
}

describe('ThankYou', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    track.mockClear()
  })

  it('renders the confirmation and the three steps', () => {
    const { container } = renderThankYou({ fromForm: true })
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/thank you, it arrived/i)
    // Scoped to the list: the Footer on the same page has list items of its own.
    expect(container.querySelectorAll('.thankyou-next__item')).toHaveLength(3)
  })

  // This is the number the ad spend is judged on, so it has to mean one sent form.
  it('counts the lead when the visitor arrives from the form', () => {
    renderThankYou({ fromForm: true })
    expect(track).toHaveBeenCalledWith('generate_lead', { form: 'contact' })
  })

  // Reloading the page, or reaching it by typing the URL, would otherwise report
  // a conversion that never happened and teach Smart Bidding the wrong lesson.
  it('counts nothing when the page is reached directly', () => {
    renderThankYou(null)
    expect(track).not.toHaveBeenCalledWith('generate_lead', expect.anything())
  })

  // A reload (or Back then Forward) restores the same history entry, fromForm
  // and key included: the second mount must not report the lead again.
  it('counts the lead once when the same entry is shown again', () => {
    const first = renderThankYou({ fromForm: true }, 'entry-1')
    first.unmount()
    renderThankYou({ fromForm: true }, 'entry-1')
    const leads = track.mock.calls.filter(([event]) => event === 'generate_lead')
    expect(leads).toHaveLength(1)
  })

  it('counts a second form sent in the same session', () => {
    renderThankYou({ fromForm: true }, 'entry-1').unmount()
    renderThankYou({ fromForm: true }, 'entry-2')
    const leads = track.mock.calls.filter(([event]) => event === 'generate_lead')
    expect(leads).toHaveLength(2)
  })

  it('offers the way back into the site', () => {
    renderThankYou({ fromForm: true })
    expect(screen.getByRole('link', { name: /look at the work/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /packages and prices/i })).toBeInTheDocument()
  })
})
