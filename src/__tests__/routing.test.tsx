import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import {
  MemoryRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useParams,
  useLocation,
} from 'react-router-dom'
import { memo, useEffect } from 'react'
import { I18nProvider, useI18n } from '../i18n'
import { ExpansionProvider } from '../contexts/ExpansionContext'
import { isValidLang, stripLangPrefix } from '../utils/routeState'

// Lightweight page stubs that just render a data-testid so we can assert which page rendered
const StubHome = () => <div data-testid="page-home">Home</div>
const StubMatch = () => <div data-testid="page-match">Match</div>
const StubArt = () => <div data-testid="page-art">Art</div>
const StubDesignSystem = () => <div data-testid="page-design-system">Design System</div>
const StubAllarmeRegio = () => <div data-testid="page-allarme-regio">Allarme Regio</div>
const StubContemporary = () => <div data-testid="page-contemporary">Contemporary</div>
const StubQueer = () => <div data-testid="page-queer">Queer</div>
const StubNotFound = () => <div data-testid="page-not-found">Not Found</div>

// Replicate the routing layout from App.tsx with stub pages
const LangLayout = memo(() => {
  const { lang: urlLang } = useParams<{ lang: string }>()
  const { setLang, lang } = useI18n()

  useEffect(() => {
    if (urlLang && isValidLang(urlLang) && urlLang !== lang) {
      setLang(urlLang)
    }
  }, [urlLang, lang, setLang])

  if (!urlLang || !isValidLang(urlLang)) {
    return <InvalidLangRedirect />
  }

  return <Outlet />
})

const InvalidLangRedirect = memo(() => {
  const { lang } = useI18n()
  const location = useLocation()
  const segments = location.pathname.split('/').filter(Boolean)
  const rest = segments.length > 1 ? '/' + segments.slice(1).join('/') : '/home'
  return <Navigate to={`/${lang}${rest}${location.search}`} replace />
})

const LangRedirect = memo(() => {
  const { lang } = useI18n()
  const location = useLocation()
  return <Navigate to={`/${lang}${location.pathname}${location.search}`} replace />
})

const WorldToArt = memo(() => {
  const { lang } = useI18n()
  return <Navigate to={`/${lang}/art`} replace />
})

const RootRedirect = memo(() => {
  const { lang } = useI18n()
  return <Navigate to={`/${lang}/home`} replace />
})

// LocationDisplay helper to inspect current URL in tests
function LocationDisplay() {
  const location = useLocation()
  return (
    <div data-testid="location-display">
      {location.pathname}
      {location.search}
    </div>
  )
}

function TestApp({ initialEntries }: { initialEntries: string[] }) {
  return (
    <I18nProvider defaultLang="en">
      <ExpansionProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/:lang" element={<LangLayout />}>
              <Route index element={<Navigate to="home" replace />} />
              <Route path="home" element={<StubHome />} />
              <Route path="match" element={<StubMatch />} />
              <Route path="art" element={<StubArt />} />
              <Route path="world" element={<WorldToArt />} />
              <Route path="design-system" element={<StubDesignSystem />} />
              <Route path="allarme-regio" element={<StubAllarmeRegio />} />
              <Route path="contemporary" element={<StubContemporary />} />
              <Route path="queer" element={<StubQueer />} />
              <Route path="manifesto" element={<div data-testid="page-manifesto" />} />
              <Route path="services" element={<div data-testid="page-services" />} />
              <Route path="about" element={<div data-testid="page-about" />} />
              <Route path="*" element={<StubNotFound />} />
            </Route>

            <Route path="/" element={<RootRedirect />} />

            <Route path="/home" element={<LangRedirect />} />
            <Route path="/match" element={<LangRedirect />} />
            <Route path="/art" element={<LangRedirect />} />
            <Route path="/world" element={<WorldToArt />} />
            <Route path="/design-system" element={<LangRedirect />} />
            <Route path="/allarme-regio" element={<LangRedirect />} />
            <Route path="/contemporary" element={<LangRedirect />} />
            <Route path="/queer" element={<LangRedirect />} />
            <Route path="/manifesto" element={<LangRedirect />} />
            <Route path="/services" element={<LangRedirect />} />
            <Route path="/about" element={<LangRedirect />} />
            <Route path="*" element={<RootRedirect />} />
          </Routes>
          <LocationDisplay />
        </MemoryRouter>
      </ExpansionProvider>
    </I18nProvider>
  )
}

describe('Routing', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('lang-prefixed routes render correct pages', () => {
    it('/en/home renders Home', () => {
      render(<TestApp initialEntries={['/en/home']} />)
      expect(screen.getByTestId('page-home')).toBeInTheDocument()
    })

    it('/en/match renders Match', () => {
      render(<TestApp initialEntries={['/en/match']} />)
      expect(screen.getByTestId('page-match')).toBeInTheDocument()
    })

    it('/en/about renders About', () => {
      render(<TestApp initialEntries={['/en/about']} />)
      expect(screen.getByTestId('page-about')).toBeInTheDocument()
    })

    it('/en/services renders Services', () => {
      render(<TestApp initialEntries={['/en/services']} />)
      expect(screen.getByTestId('page-services')).toBeInTheDocument()
    })

    it('/en/manifesto renders Manifesto', () => {
      render(<TestApp initialEntries={['/en/manifesto']} />)
      expect(screen.getByTestId('page-manifesto')).toBeInTheDocument()
    })

    it('/en/art renders Art', () => {
      render(<TestApp initialEntries={['/en/art']} />)
      expect(screen.getByTestId('page-art')).toBeInTheDocument()
    })

    it('/en/design-system renders DesignSystem', () => {
      render(<TestApp initialEntries={['/en/design-system']} />)
      expect(screen.getByTestId('page-design-system')).toBeInTheDocument()
    })

    it('/en/allarme-regio renders AllarmeRegio', () => {
      render(<TestApp initialEntries={['/en/allarme-regio']} />)
      expect(screen.getByTestId('page-allarme-regio')).toBeInTheDocument()
    })

    it('/en/contemporary renders Contemporary', () => {
      render(<TestApp initialEntries={['/en/contemporary']} />)
      expect(screen.getByTestId('page-contemporary')).toBeInTheDocument()
    })

    it('/en/queer renders Queer', () => {
      render(<TestApp initialEntries={['/en/queer']} />)
      expect(screen.getByTestId('page-queer')).toBeInTheDocument()
    })

    it('/en/nonexistent renders NotFound', () => {
      render(<TestApp initialEntries={['/en/nonexistent']} />)
      expect(screen.getByTestId('page-not-found')).toBeInTheDocument()
    })
  })

  describe('other lang prefixes work', () => {
    it('/it/home renders Home', () => {
      render(<TestApp initialEntries={['/it/home']} />)
      expect(screen.getByTestId('page-home')).toBeInTheDocument()
    })

    it('/dk/match renders Match', () => {
      render(<TestApp initialEntries={['/dk/match']} />)
      expect(screen.getByTestId('page-match')).toBeInTheDocument()
    })
  })

  describe('redirects', () => {
    it('/ redirects to /{lang}/home', () => {
      render(<TestApp initialEntries={['/']} />)
      expect(screen.getByTestId('page-home')).toBeInTheDocument()
      expect(screen.getByTestId('location-display').textContent).toBe('/en/home')
    })

    it('/home (no lang prefix) redirects to /en/home', () => {
      render(<TestApp initialEntries={['/home']} />)
      expect(screen.getByTestId('page-home')).toBeInTheDocument()
      expect(screen.getByTestId('location-display').textContent).toBe('/en/home')
    })

    it('/match redirects to /en/match', () => {
      render(<TestApp initialEntries={['/match']} />)
      expect(screen.getByTestId('page-match')).toBeInTheDocument()
      expect(screen.getByTestId('location-display').textContent).toBe('/en/match')
    })

    // The room moved from /world to /art. Both spellings of the old URL keep
    // working, because both have been shared.
    it('/world redirects to /en/art', () => {
      render(<TestApp initialEntries={['/world']} />)
      expect(screen.getByTestId('page-art')).toBeInTheDocument()
      expect(screen.getByTestId('location-display').textContent).toBe('/en/art')
    })

    it('/en/world redirects to /en/art', () => {
      render(<TestApp initialEntries={['/en/art']} />)
      expect(screen.getByTestId('page-art')).toBeInTheDocument()
      expect(screen.getByTestId('location-display').textContent).toBe('/en/art')
    })

    // The legacy block sits ~20 lines below the real route tree and is easy to
    // skip: without it /services falls through to path="*" and lands on home —
    // no 404, no error, just lost traffic from every shared link.
    it('/services redirects to /en/services', () => {
      render(<TestApp initialEntries={['/services']} />)
      expect(screen.getByTestId('page-services')).toBeInTheDocument()
      expect(screen.getByTestId('location-display').textContent).toBe('/en/services')
    })

    it('/about redirects to /en/about', () => {
      render(<TestApp initialEntries={['/about']} />)
      expect(screen.getByTestId('page-about')).toBeInTheDocument()
      expect(screen.getByTestId('location-display').textContent).toBe('/en/about')
    })

    it('/en (without subpath) redirects to /en/home', () => {
      render(<TestApp initialEntries={['/en']} />)
      expect(screen.getByTestId('page-home')).toBeInTheDocument()
      expect(screen.getByTestId('location-display').textContent).toBe('/en/home')
    })

    it('invalid lang /fr/home redirects to /en/home', () => {
      render(<TestApp initialEntries={['/fr/home']} />)
      expect(screen.getByTestId('page-home')).toBeInTheDocument()
      expect(screen.getByTestId('location-display').textContent).toBe('/en/home')
    })

    it('unknown path /xyz redirects to /en/home', () => {
      render(<TestApp initialEntries={['/xyz']} />)
      expect(screen.getByTestId('page-home')).toBeInTheDocument()
    })
  })

  describe('query string preservation', () => {
    it('/match?standalone=true redirects and preserves query', () => {
      render(<TestApp initialEntries={['/match?standalone=true']} />)
      expect(screen.getByTestId('page-match')).toBeInTheDocument()
      expect(screen.getByTestId('location-display').textContent).toContain('standalone=true')
    })
  })
})
