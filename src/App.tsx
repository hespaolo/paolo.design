import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
  useParams,
  useLocation,
  useNavigationType,
} from 'react-router-dom'
import { memo, Suspense, lazy, useEffect, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import Navbar from './components/navigation/Navbar'
import AnimatedTitle from './components/navigation/AnimatedTitle'
import ErrorBoundary from './components/common/ErrorBoundary'
import RouteAnnouncer from './components/common/RouteAnnouncer'
import { ExpansionProvider } from './contexts/ExpansionContext'
import tokens from './utils/designTokens'
import { CONTACT_FORM_ENABLED } from './config/contact'
import './App.css'
import { useI18n } from './i18n'
import { useRoutePageState } from './hooks/useRoutePageState'
import { usePageCanvasColor } from './hooks/usePageCanvasColor'
import { isValidLang, stripLangPrefix } from './utils/routeState'
import { trackPageview } from './utils/analytics'

// Styled console log for PAOLO.DESIGN — DO NOT REMOVE
// Source: https://stackoverflow.com/a — Posted by Jesus Africano — Retrieved 2026-01-16, License CC BY-SA 4.0
console.log(
  '%cPAOLO.DESIGN',
  "font-family: 'Futura', 'Futura-Bold', sans-serif; font-weight: bold; font-size: 72px; background: linear-gradient(90deg, #ff0000, #ff7f00, #ffff00, #00ff00, #0000ff, #4b0082, #9400d3); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;",
)

// Home is the entry route: eager so first paint never waits on a chunk.
import Home from './pages/Home'
import CookieBanner from './components/legal/CookieBanner'

// Everything else is lazy — off the critical path, then warmed by an
// idle-time prefetch (prefetchRoutes below) so transitions stay instant.
const Match = lazy(() => import('./pages/Match'))
const Art = lazy(() => import('./pages/Art'))
const AllarmeRegio = lazy(() => import('./pages/AllarmeRegio'))
const Contemporary = lazy(() => import('./pages/Contemporary'))
const Queer = lazy(() => import('./pages/Queer'))
const ProjectPage = lazy(() => import('./pages/ProjectPage'))
const NotFound = lazy(() => import('./pages/NotFound'))
const DesignSystem = lazy(() => import('./pages/DesignSystem'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const CookiePolicy = lazy(() => import('./pages/CookiePolicy'))
const Manifesto = lazy(() => import('./pages/Manifesto'))
const Services = lazy(() => import('./pages/Services'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const ThankYou = lazy(() => import('./pages/ThankYou'))

// import() shares the module registry with React.lazy, so routes prefetched
// here mount with no LoadingFallback flash on navigation.
const prefetchRoutes = () => {
  import('./pages/ProjectPage')
  import('./pages/Match')
  import('./pages/Art')
  import('./pages/Contemporary')
  import('./pages/Queer')
  import('./pages/AllarmeRegio')
  import('./pages/Manifesto')
  import('./pages/Services')
  import('./pages/About')
}

/** Keyboard users jump straight past the chrome to the page content. */
const SkipLink = memo(() => {
  const { t } = useI18n()
  return (
    <a href="#main" className="skip-link">
      {t('a11y.skip_to_content')}
    </a>
  )
})

SkipLink.displayName = 'SkipLink'

// Optimized loading component
const LoadingFallback = memo(() => {
  const { t } = useI18n()
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        color: tokens.color.base.white,
        fontSize: tokens.typography.fontSize.lg,
        background: tokens.color.base.black,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: tokens.spacing.scale['5'],
        }}
      >
        <div
          className="loading-spinner"
          style={{
            width: tokens.spacing.scale['12'],
            height: tokens.spacing.scale['12'],
            border: 'var(--stroke)',
            borderTop: `${tokens.border.width.thick} solid ${tokens.color.base.white}`,
            borderRadius: tokens.border.radius.circle,
          }}
        />
        <span>{t('common.loading')}</span>
      </div>
    </div>
  )
})

LoadingFallback.displayName = 'LoadingFallback'

// Animated wrapper component for routes
/* This wrapper mounts at `opacity: 0` and the prerender snapshots that inline
   style, so every static page ships invisible and paints only once the bundle
   has hydrated (4 to 5 s of render delay on the LCP of every route, measured
   2026-09-15). Mounting the first wrapper visible was tried and reverted the
   same day: `createRoot().render()` replaces the static DOM with the Suspense
   fallback until the lazy route chunk mounts, so the page that had just painted
   went dark for 300 to 800 ms and faded back in, and the SF Pro swap moved the
   text by a CLS of 0.3 that the opacity currently hides. The fix that keeps the
   UI as it is needs `hydrateRoot` with the route chunk loaded before hydration
   (see technical-decisions.md). */
const AnimatedRouteWrapper = memo(
  ({ children, routeKey }: { children: ReactNode; routeKey: string }) => {
    const { location } = useRoutePageState()

    const strippedPath = stripLangPrefix(location.pathname)

    useLayoutEffect(() => {
      if (routeKey === 'match' && strippedPath === '/match') {
        window.scrollTo(0, 0)
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
      }
    }, [routeKey, strippedPath])

    useEffect(() => {
      if (routeKey === 'match' && strippedPath === '/match') {
        const resetScroll = () => {
          window.scrollTo(0, 0)
          document.documentElement.scrollTop = 0
          document.body.scrollTop = 0
        }

        // Reset on next frame to catch late browser scroll restoration
        requestAnimationFrame(() => {
          resetScroll()
          // Also reset after a short delay as fallback
          setTimeout(() => resetScroll(), 0)
        })
      }
    }, [routeKey, strippedPath])

    return (
      <motion.div
        key={routeKey}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        style={
          routeKey === 'home'
            ? { position: 'relative', zIndex: tokens.layout.zIndex.base }
            : undefined
        }
      >
        {children}
      </motion.div>
    )
  },
)

AnimatedRouteWrapper.displayName = 'AnimatedRouteWrapper'

/** Syncs the /:lang URL param with the i18n context */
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

LangLayout.displayName = 'LangLayout'

/** Redirects invalid lang codes to the stored/default lang, preserving the rest of the path */
const InvalidLangRedirect = memo(() => {
  const { lang } = useI18n()
  const location = useLocation()
  const segments = location.pathname.split('/').filter(Boolean)
  const rest = segments.length > 1 ? '/' + segments.slice(1).join('/') : '/home'
  return <Navigate to={`/${lang}${rest}${location.search}`} replace />
})

InvalidLangRedirect.displayName = 'InvalidLangRedirect'

/** Redirects old paths without a lang prefix (e.g. /home -> /en/home) */
const LangRedirect = memo(() => {
  const { lang } = useI18n()
  const location = useLocation()
  return <Navigate to={`/${lang}${location.pathname}${location.search}`} replace />
})

LangRedirect.displayName = 'LangRedirect'

/** /world and /:lang/world both land on the room's current URL, /:lang/art. */
const WorldToArt = memo(() => {
  const { lang } = useI18n()
  return <Navigate to={`/${lang}/art`} replace />
})

WorldToArt.displayName = 'WorldToArt'

/** Redirects root / to /{lang}/home */
const RootRedirect = memo(() => {
  const { lang } = useI18n()
  return <Navigate to={`/${lang}/home`} replace />
})

RootRedirect.displayName = 'RootRedirect'

const SCROLL_KEY_PREFIX = 'scroll:'
/* Same positions, keyed by route instead of by history entry: a pushed
   navigation creates a brand new key, so a link that wants to land where you
   left a page (the project page's "all projects") has nothing to look up
   under the key store. */
const SCROLL_PATH_PREFIX = 'scroll:path:'

/* Reloading the home page starts you at the top.

   Everywhere else, restoring the position on reload is the right call — you
   were reading something. The home page opens on the hero, and landing halfway
   down a reloaded home reads as a broken scroll position rather than a restored
   one. Module scope and consumed once, because the navigation entry keeps
   reporting 'reload' for the life of the document: without the flag, a genuine
   back-navigation to home later in the same session would be skipped too. */
let pendingReload =
  typeof performance !== 'undefined' &&
  (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)
    ?.type === 'reload'
// Route swap timing: the AnimatedRouteWrapper fade is 0.3s (mode="wait"), so
// the incoming page exists only after that — don't assert scroll before it.
const RESTORE_START_DELAY_MS = 320
// Give lazy chunks/images this long to grow the page to the saved position.
const RESTORE_WINDOW_MS = 2500

/**
 * history.scrollRestoration is 'manual' (the browser would otherwise restore
 * against the wrong DOM mid route-swap), so back/forward restoration is
 * re-implemented here: save the outgoing entry's position when the location
 * changes, and on POP re-assert the saved position until the incoming page is
 * tall enough to honour it — the route fade unmounts the old page first,
 * which collapses the document and clamps scroll to 0. Pushed navigations
 * keep the existing per-page scroll-to-top behaviour, unless the link asks for
 * the position back with `state={{ restoreScroll: true }}` — then the route's
 * last known position is used. Any user input cancels the restore.
 */
const ScrollMemory = memo(() => {
  const location = useLocation()
  const navType = useNavigationType()
  const prevKeyRef = useRef(location.key)
  const prevPathRef = useRef(stripLangPrefix(location.pathname))

  const save = (key: string, path: string) => {
    try {
      const y = String(Math.round(window.scrollY))
      sessionStorage.setItem(SCROLL_KEY_PREFIX + key, y)
      sessionStorage.setItem(SCROLL_PATH_PREFIX + path, y)
    } catch {
      // storage full or blocked — restoration just won't happen
    }
  }

  // Reload safety: persist the current entry's position as the page unloads,
  // so a reload (which react-router reports as POP) restores too.
  useEffect(() => {
    const onPageHide = () => save(prevKeyRef.current, prevPathRef.current)
    window.addEventListener('pagehide', onPageHide)
    return () => window.removeEventListener('pagehide', onPageHide)
  }, [])

  useEffect(() => {
    const prevKey = prevKeyRef.current
    if (prevKey !== location.key) {
      // The old page is still mounted at this point (the exit fade runs
      // after), so window.scrollY is still the outgoing entry's position.
      save(prevKey, prevPathRef.current)
      prevKeyRef.current = location.key
      prevPathRef.current = stripLangPrefix(location.pathname)
    }

    const askedForRestore =
      (location.state as { restoreScroll?: boolean } | null)?.restoreScroll === true
    if (navType !== 'POP' && !askedForRestore) return

    if (navType === 'POP' && pendingReload) {
      pendingReload = false
      if (stripLangPrefix(location.pathname) === '/home') {
        window.scrollTo(0, 0)
        return
      }
    }

    let raw: string | null = null
    try {
      raw = sessionStorage.getItem(
        navType === 'POP'
          ? SCROLL_KEY_PREFIX + location.key
          : SCROLL_PATH_PREFIX + stripLangPrefix(location.pathname),
      )
    } catch {
      return
    }
    if (raw == null) return
    const target = Math.max(0, parseInt(raw, 10) || 0)

    let raf = 0
    let settled = 0
    const startAt = performance.now() + RESTORE_START_DELAY_MS
    const deadline = performance.now() + RESTORE_WINDOW_MS
    const stop = () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('keydown', stop)
    }
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    window.addEventListener('keydown', stop)

    const tick = () => {
      const now = performance.now()
      if (now >= startAt) {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight
        if (maxScroll >= target) {
          if (Math.abs(window.scrollY - target) > 1) window.scrollTo(0, target)
          // hold for a few frames so late layout shifts can't undo it
          settled++
          if (settled >= 3) {
            stop()
            return
          }
        } else {
          settled = 0
        }
      }
      if (now < deadline) {
        raf = requestAnimationFrame(tick)
      } else {
        stop()
      }
    }
    raf = requestAnimationFrame(tick)
    return stop
  }, [location.key, location.pathname, location.state, navType])

  return null
})

ScrollMemory.displayName = 'ScrollMemory'

const AnimatedRoutes = memo(() => {
  const { location } = useRoutePageState()
  usePageCanvasColor()

  useEffect(() => {
    trackPageview(location.pathname + location.search, document.title)
  }, [location.pathname, location.search])

  return (
    <Suspense fallback={<LoadingFallback />}>
      {/* No `location` prop here: passing one (even the live location) makes
          react-router hardcode navigationType to POP for the whole tree,
          which breaks the PUSH/POP gating in ProjectPage/LegalPageLayout
          and ScrollMemory's restore logic. */}
      <Routes>
        {/* Lang-prefixed routes */}
        <Route path="/:lang" element={<LangLayout />}>
          <Route index element={<Navigate to="home" replace />} />
          <Route
            path="home"
            element={
              <AnimatedRouteWrapper routeKey="home">
                <Home />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="match"
            element={
              <AnimatedRouteWrapper routeKey="match">
                <Match />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="art"
            element={
              <AnimatedRouteWrapper routeKey="art">
                <Art />
              </AnimatedRouteWrapper>
            }
          />
          {/* The room lived at /world until every label on the site — the menu,
              the SEO title, the home section — turned out to say "art" instead.
              The old URL keeps working: it has been shared. */}
          <Route path="world" element={<WorldToArt />} />
          <Route
            path="design-system"
            element={
              <AnimatedRouteWrapper routeKey="design-system">
                <DesignSystem />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="allarme-regio"
            element={
              <AnimatedRouteWrapper routeKey="allarme-regio">
                <AllarmeRegio />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="contemporary"
            element={
              <AnimatedRouteWrapper routeKey="contemporary">
                <Contemporary />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="queer"
            element={
              <AnimatedRouteWrapper routeKey="queer">
                <Queer />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="manifesto"
            element={
              <AnimatedRouteWrapper routeKey="manifesto">
                <Manifesto />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="services"
            element={
              <AnimatedRouteWrapper routeKey="services">
                <Services />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="about"
            element={
              <AnimatedRouteWrapper routeKey="about">
                <About />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="project/:id"
            element={
              <AnimatedRouteWrapper routeKey="project">
                <ProjectPage />
              </AnimatedRouteWrapper>
            }
          />
          {/* Off while CONTACT_FORM_ENABLED is false: /:lang/contact falls to the 404. */}
          {CONTACT_FORM_ENABLED && (
            <Route
              path="contact"
              element={
                <AnimatedRouteWrapper routeKey="contact">
                  <Contact />
                </AnimatedRouteWrapper>
              }
            />
          )}
          <Route
            path="thank-you"
            element={
              <AnimatedRouteWrapper routeKey="thank-you">
                <ThankYou />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="privacy"
            element={
              <AnimatedRouteWrapper routeKey="privacy">
                <PrivacyPolicy />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="cookie-policy"
            element={
              <AnimatedRouteWrapper routeKey="cookie-policy">
                <CookiePolicy />
              </AnimatedRouteWrapper>
            }
          />
          <Route
            path="*"
            element={
              <AnimatedRouteWrapper routeKey="not-found">
                <NotFound />
              </AnimatedRouteWrapper>
            }
          />
        </Route>

        {/* Root redirect */}
        <Route path="/" element={<RootRedirect />} />

        {/* Backward-compat: old paths without lang prefix redirect to /{lang}/path */}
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
        {CONTACT_FORM_ENABLED && <Route path="/contact" element={<LangRedirect />} />}
        <Route path="/project/:id" element={<LangRedirect />} />
        <Route path="/privacy" element={<LangRedirect />} />
        <Route path="/cookie-policy" element={<LangRedirect />} />
        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </Suspense>
  )
})

AnimatedRoutes.displayName = 'AnimatedRoutes'

const AppShell = memo(() => {
  const { hideChrome } = useRoutePageState()

  // Warm the lazy route chunks once the main thread is idle (setTimeout
  // fallback: requestIdleCallback is a recent addition on iOS Safari).
  useEffect(() => {
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(prefetchRoutes, { timeout: 4000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = window.setTimeout(prefetchRoutes, 2500)
    return () => window.clearTimeout(id)
  }, [])

  return (
    <div className="app">
      <ScrollMemory />
      <SkipLink />
      <AnimatedTitle />
      {!hideChrome && <Navbar />}
      <main id="main">
        <AnimatedRoutes />
      </main>
      <RouteAnnouncer />
      <CookieBanner />
    </div>
  )
})

AppShell.displayName = 'AppShell'

const App = memo(() => {
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
  }, [])

  return (
    <ErrorBoundary>
      <ExpansionProvider>
        <Router>
          <AppShell />
        </Router>
      </ExpansionProvider>
    </ErrorBoundary>
  )
})

App.displayName = 'App'

export default App
