import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Contact from '../Contact'
import { renderWithProviders } from '../../test/renderWithProviders'

const navigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...actual, useNavigate: () => navigate }
})

function renderContact(lang: 'en' | 'it' | 'dk' = 'en', search = '') {
  return renderWithProviders(<Contact />, {
    lang,
    routerProps: { initialEntries: [`/${lang}/contact${search}`] },
  })
}

/** The four required fields, filled with something that passes validation. */
async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/your name/i), 'Giulia Rossi')
  await user.type(screen.getByLabelText(/^email$/i), 'giulia@studio.it')
  await user.click(screen.getByRole('radio', { name: 'Website' }))
  await user.type(
    screen.getByLabelText(/tell me about the project/i),
    'We are opening a second location and the current site is five years old.',
  )
}

describe('Contact', () => {
  beforeEach(() => {
    localStorage.clear()
    navigate.mockClear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders the six fields', () => {
    renderContact()
    expect(screen.getByLabelText(/your name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^email$/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/what you do/i)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /what you need/i })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /rough budget/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/tell me about the project/i)).toBeInTheDocument()
  })

  // The whole point of the page: a submission that cannot be replied to is worse
  // than no submission, because the ad click was still paid for.
  it('blocks an empty submit and does not call the API', async () => {
    const user = userEvent.setup()
    renderContact()
    await user.click(screen.getByRole('button', { name: /send the request/i }))

    expect(fetch).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
    const summary = await screen.findByRole('alert')
    expect(summary).toHaveTextContent(/something is missing/i)
    expect(summary).toHaveTextContent(/your name is missing/i)
  })

  it('rejects a malformed email', async () => {
    const user = userEvent.setup()
    renderContact()
    await user.type(screen.getByLabelText(/your name/i), 'Giulia Rossi')
    await user.type(screen.getByLabelText(/^email$/i), 'giulia@nope')
    await user.click(screen.getByRole('radio', { name: 'Website' }))
    await user.type(screen.getByLabelText(/tell me about the project/i), 'A long enough message.')
    await user.click(screen.getByRole('button', { name: /send the request/i }))

    expect(fetch).not.toHaveBeenCalled()
    expect(await screen.findByRole('alert')).toHaveTextContent(/does not look valid/i)
  })

  it('posts the request and goes to the thank-you page', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue({ ok: true } as Response)
    renderContact()
    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /send the request/i }))

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))
    const [url, init] = vi.mocked(fetch).mock.calls[0]
    expect(url).toBe('/api/contact')
    const sent = JSON.parse(String((init as RequestInit).body))
    expect(sent).toMatchObject({
      name: 'Giulia Rossi',
      email: 'giulia@studio.it',
      need: 'website',
      lang: 'en',
    })

    // `fromForm` is what lets ThankYou tell a real submission from a reload.
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith('/en/thank-you', {
        replace: true,
        state: { fromForm: true },
      }),
    )
  })

  // A lead lost to a 500 must be visible, not swallowed: the visitor has to know
  // to try again, otherwise the ad spend bought a message nobody ever receives.
  it('keeps the visitor on the page and says so when the server fails', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 502 } as Response)
    renderContact()
    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /send the request/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/did not go through/i)
    expect(navigate).not.toHaveBeenCalled()
  })

  it('says so when the network is down', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockRejectedValue(new Error('offline'))
    renderContact()
    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /send the request/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/no connection/i)
    expect(navigate).not.toHaveBeenCalled()
  })

  // One ad group per service: the ad says "brand identity", the form arrives ticked.
  it('preselects the need from the query string', () => {
    renderContact('en', '?need=brand')
    expect(screen.getByRole('radio', { name: 'Brand identity' })).toBeChecked()
  })

  it('ignores a need that is not one of the options', () => {
    renderContact('en', '?need=dropTable')
    for (const option of ['Brand identity', 'Website', 'Both', 'Something else']) {
      expect(screen.getByRole('radio', { name: option })).not.toBeChecked()
    }
  })

  // The campaign parameters are the only way a lead can be attributed to the ad
  // group that paid for it, so they must survive the round trip.
  it('carries the campaign parameters to the server', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue({ ok: true } as Response)
    renderContact('en', '?utm_source=google&utm_campaign=brand-it&gclid=abc123')
    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /send the request/i }))

    await waitFor(() => expect(fetch).toHaveBeenCalled())
    const sent = JSON.parse(String((vi.mocked(fetch).mock.calls[0][1] as RequestInit).body))
    expect(sent.campaign).toEqual({
      utm_source: 'google',
      utm_campaign: 'brand-it',
      gclid: 'abc123',
    })
  })

  it('ships the honeypot field empty', () => {
    const { container } = renderContact()
    const trap = container.querySelector('input[name="hp_field"]')
    expect(trap).toBeInTheDocument()
    expect(trap).toHaveValue('')
  })

  it('renders in all three languages', () => {
    for (const [lang, label] of [
      ['it', /raccontami cosa ti serve/i],
      ['dk', /fortæl mig hvad du har brug for/i],
    ] as const) {
      localStorage.clear()
      const { unmount } = renderContact(lang)
      expect(screen.getByRole('heading', { level: 1, name: label })).toBeInTheDocument()
      unmount()
    }
  })
})
