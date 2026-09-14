import { useState, useCallback, memo, useEffect, useRef } from 'react'
import type { MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Navbar.css'
import { useI18n } from '../../i18n'
import { useExpansion } from '../../contexts/ExpansionContext'
import { useHideOnScroll } from '../../hooks/useHideOnScroll'
import { useRoutePageState } from '../../hooks/useRoutePageState'
import { stripLangPrefix, isValidLang } from '../../utils/routeState'
import { trackClick } from '../../utils/analytics'
import { smoothScrollTo } from '../../utils/smoothScroll'
import { isPlainLeftClick } from '../../utils/linkClick'
import LogoButton from './LogoButton'
import { useFocusTrap } from '../../hooks/useFocusTrap'

const DESKTOP_BREAKPOINT = 1024

/** Section IDs observed for scroll-based active state on home (document order). */
const HOME_SECTION_IDS = ['about-section', 'websites-section', 'contacts-section'] as const

/** Vertical offset (px) from top of viewport: section containing this line is considered active. */
const ACTIVE_SECTION_THRESHOLD = 120

/* Every entry in the bar and the menu is an <a href>, not a <button>.

   As buttons they were invisible to search engines, which follow links and
   never click: /about had a single inbound link on the whole site, and nothing
   in the navigation counted as one. The click handlers are unchanged. A plain
   left click is taken over (smooth scroll to a home section, the menu closing,
   the language switch) and the default navigation is cancelled; a click with a
   modifier, or a middle click, falls through to the browser, so "open in a new
   tab" works as it does on any link. */

/** `hreflang` of a language option: the URLs say dk, the language code is da. */
const hrefLangFor = (code: string) => (code === 'dk' ? 'da' : code)

const Navbar = memo(() => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState('en')
  const [isDesktop, setIsDesktop] = useState(false)
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null)
  // Content scrolls underneath a fixed, fully transparent bar: on a text page
  // the labels ended up sitting on top of the headline. A backdrop appears as
  // soon as anything is behind it, and stays off at the top so the hero keeps
  // its clean look.
  const [scrolled, setScrolled] = useState(false)
  const menuOverlayRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  // Keep Tab inside the full-screen menu while it's open.
  useFocusTrap(menuOverlayRef, isMenuOpen)
  const { t, lang, setLang, available } = useI18n()
  const { isExpanded } = useExpansion()
  const { location, pageType } = useRoutePageState()
  const pendingSectionRef = useRef<string | null>(null)
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentScrollTargetRef = useRef<string | null>(null)
  const rafRef = useRef<number | null>(null)
  const alwaysShowNavbar = isDesktop
  const hidden = useHideOnScroll({
    disabled: pageType === 'match-page' || alwaysShowNavbar,
    paused: isMenuOpen,
  })

  const handleMenuToggle = useCallback(() => {
    setIsMenuOpen(prev => {
      trackClick(prev ? 'menu-close' : 'menu-open', { source: 'navbar' })
      return !prev
    })
  }, [])

  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = 'hidden'
      document.body.classList.add('navbar-menu-open')
    } else {
      document.body.style.overflow = ''
      document.body.classList.remove('navbar-menu-open')
    }
    return () => {
      document.body.style.overflow = ''
      document.body.classList.remove('navbar-menu-open')
    }
  }, [isMenuOpen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const handleLanguageChange = useCallback(
    (languageCode: string) => {
      const code = languageCode.toLowerCase()
      if (!isValidLang(code)) return
      trackClick(`lang-${code}`, { source: 'navbar', language: code })
      setSelectedLanguage(code)
      setLang(code)
      const rest = stripLangPrefix(location.pathname)
      navigate(`/${code}${rest}${location.search}`, { replace: true })
    },
    [setLang, navigate, location.pathname, location.search],
  )

  const languages = available.map(l => ({ code: l, name: t(`lang.${l}`) }))

  useEffect(() => {
    setSelectedLanguage(lang)
  }, [lang])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`)
    const update = () => setIsDesktop(mql.matches)
    update()
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [])

  const scrollToSection = useCallback((sectionId: string) => {
    // Clear any pending timeout to prevent race conditions
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current)
      scrollTimeoutRef.current = null
    }

    // Update the current scroll target to prevent race conditions
    currentScrollTargetRef.current = sectionId

    const attemptScroll = (retries = 3, targetId: string): void => {
      // Check if this scroll request is still the current target
      // If a new scroll was requested, abort this attempt
      if (currentScrollTargetRef.current !== targetId) {
        return
      }

      const element = document.getElementById(targetId)
      if (element) {
        const rect = element.getBoundingClientRect()
        // Check if element has valid dimensions (is rendered)
        // Also check if it's actually in the document flow (has a position)
        if (rect.height > 0 || rect.width > 0) {
          // Double-check we're still the current target before scrolling
          if (currentScrollTargetRef.current !== targetId) {
            return
          }

          const offset = 80 // Offset for navbar
          // Skip most of the section's own top padding, keeping a small gap.
          // Without this a section with 120px of internal padding puts its
          // heading 200px below the navbar — a screenful of empty page.
          const COMFORT_GAP = 24
          const paddingTop = parseFloat(getComputedStyle(element).paddingTop) || 0
          const absorbed = Math.max(0, paddingTop - COMFORT_GAP)
          const elementPosition = rect.top
          const offsetPosition = elementPosition + window.pageYOffset - offset + absorbed

          smoothScrollTo(offsetPosition)
          return // Successfully scrolled, exit
        }
      }

      // Retry if element not ready and we have retries left
      if (retries > 0) {
        requestAnimationFrame(() => {
          // Check again if we're still the current target before retrying
          if (currentScrollTargetRef.current === targetId) {
            attemptScroll(retries - 1, targetId)
          }
        })
      }
      // If no retries left and element still not found, silently fail
    }

    // Try scrolling immediately
    attemptScroll(3, sectionId)
  }, [])

  const strippedPath = stripLangPrefix(location.pathname)

  useEffect(() => {
    if (strippedPath === '/home' && pendingSectionRef.current) {
      // Clear any existing timeout before setting a new one
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current)
      }

      // First, ensure we're at the top of the page
      window.scrollTo(0, 0)

      // Wait for DOM to update, then scroll
      scrollTimeoutRef.current = setTimeout(() => {
        const sectionId = pendingSectionRef.current
        pendingSectionRef.current = null

        if (sectionId) {
          // Use requestAnimationFrame to ensure DOM is ready
          requestAnimationFrame(() => {
            scrollToSection(sectionId)
            // Clear the timeout ref after scrollToSection has had a chance to use it
            scrollTimeoutRef.current = null
          })
        } else {
          // If no sectionId, clear immediately
          scrollTimeoutRef.current = null
        }
      }, 50)

      return () => {
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current)
          scrollTimeoutRef.current = null
        }
        // Clear scroll target to cancel any pending scroll operations
        currentScrollTargetRef.current = null
      }
    } else {
      // Clear scroll target when not on home page
      currentScrollTargetRef.current = null
    }
  }, [strippedPath, scrollToSection])

  // Scroll-based active section on home: at most one of Home / About / Websites / Contacts is active
  useEffect(() => {
    if (strippedPath !== '/home') {
      setActiveSectionId(null)
      return
    }

    const updateActiveSection = () => {
      // Active = the LAST section (document order) whose top has crossed the
      // threshold line. Requiring the line to be INSIDE a section's rect made
      // the underline fall back to Home inside the margin gaps between
      // sections (margins are not part of getBoundingClientRect), flickering
      // Home -> next link on every section boundary.
      let current: string | null = null
      for (const id of HOME_SECTION_IDS) {
        const el = document.getElementById(id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= ACTIVE_SECTION_THRESHOLD) {
          current = id
        }
      }
      setActiveSectionId(current)
    }

    const onScroll = () => {
      if (rafRef.current != null) return
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null
        updateActiveSection()
      })
    }

    updateActiveSection()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      setActiveSectionId(null)
    }
  }, [strippedPath])

  const menuItems: {
    key: string
    path: string | null
    sectionId?: string
    gradient?: 'art' | 'match'
  }[] = [
    { key: 'nav.home', path: '/home' },
    // The full page, not the home teaser: /about is prerendered, indexed and in
    // the sitemap, and until now nothing in the navbar pointed at it — its only
    // internal link was on the back of a card. The home section stays as the
    // teaser it is, with its own link through to the same page.
    { key: 'nav.about', path: '/about' },
    { key: 'nav.websites', path: null, sectionId: 'websites-section' },
    { key: 'nav.contacts_cv', path: null, sectionId: 'contacts-section' },
    // Services took the manifesto's slot: the navbar is the most expensive space
    // on the site, and a page that converts earns it over one that explains.
    // The manifesto stays reachable from the home teaser and the footer.
    { key: 'nav.services', path: '/services' },
    { key: 'nav.art', path: '/art', gradient: 'art' },
    { key: 'nav.do_we_match', path: '/match', gradient: 'match' },
  ]

  const handleMenuItemClick = useCallback(
    (item: { key: string; path: string | null; sectionId?: string }) => {
      trackClick(`nav-${item.key}`, {
        source: 'navbar',
        destination: item.path ?? item.sectionId ?? '',
      })
      if (item.sectionId) {
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current)
          scrollTimeoutRef.current = null
        }

        if (strippedPath === '/home') {
          pendingSectionRef.current = null
          scrollToSection(item.sectionId)
          setIsMenuOpen(false)
        } else {
          pendingSectionRef.current = item.sectionId
          navigate(`/${lang}/home`)
          setIsMenuOpen(false)
        }
      } else if (item.path) {
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current)
          scrollTimeoutRef.current = null
        }
        pendingSectionRef.current = null
        currentScrollTargetRef.current = null
        if (item.path === '/home' && strippedPath === '/home') {
          smoothScrollTo(0)
        } else {
          navigate(`/${lang}${item.path}`)
          if (item.path === '/home') {
            setTimeout(() => smoothScrollTo(0), 100)
          }
        }
        setIsMenuOpen(false)
      } else {
        setIsMenuOpen(false)
      }
    },
    [strippedPath, navigate, scrollToSection, lang],
  )

  // Home sections have no page of their own: their link is the home page plus
  // the section's anchor.
  const hrefFor = (item: (typeof menuItems)[number]) =>
    item.path ? `/${lang}${item.path}` : `/${lang}/home#${item.sectionId}`

  const onMenuLinkClick =
    (item: (typeof menuItems)[number]) => (event: MouseEvent<HTMLAnchorElement>) => {
      if (!isPlainLeftClick(event)) return
      event.preventDefault()
      handleMenuItemClick(item)
    }

  // Single source of truth for active desktop nav link: at most one underlined at a time
  const getIsActive = useCallback(
    (item: (typeof menuItems)[number]) => {
      if (strippedPath === '/home') {
        if (item.path === '/home') return activeSectionId === null
        if (item.sectionId) return activeSectionId === item.sectionId
        return false
      }
      return item.path != null && strippedPath === item.path
    },
    [strippedPath, activeSectionId],
  )

  return (
    <nav
      className={`navbar ${pageType} ${scrolled ? 'is-scrolled' : ''} ${hidden || isExpanded ? 'hide-nav' : ''}`}
      aria-label={t('aria.secondary_nav')}
    >
      {/* Progressive-blur scrim. Three stacked layers, each blurring what the
          one below it already blurred and masked to a shorter band, so the blur
          is strongest against the top edge and gone by the bottom — a hard cut
          would read as a bar sitting on the page. Colour and geometry come from
          the --nav-scrim-* variables in Navbar.css, which is also where the
          light and dark page variants live. */}
      <div className="navbar-scrim" aria-hidden="true">
        <span className="navbar-scrim-layer" />
        <span className="navbar-scrim-layer" />
        <span className="navbar-scrim-layer" />
        <span className="navbar-scrim-tint" />
      </div>
      <div className="navbar-container">
        <nav
          className={`navigation ${hidden || isExpanded ? 'hide-nav' : ''}`}
          aria-label={t('aria.primary_nav')}
        >
          <div className={`nav-container ${pageType}`}>
            <LogoButton />
          </div>
        </nav>
        {/* Menu Toggle on the left */}
        <button
          className="menu-toggle tap-44"
          onClick={handleMenuToggle}
          aria-label={t('aria.menu_toggle')}
          aria-expanded={isMenuOpen}
        >
          <div className={`hamburger ${isMenuOpen ? 'open' : ''}`}>
            <span></span>
            <p className="menu-text">{t('nav.menu')}</p>
            <span></span>
          </div>
        </button>

        {/* Desktop inline nav links (visible >= 1024px, hidden on mobile via CSS) */}
        <div className="desktop-nav-links">
          {menuItems.map(item => {
            const isActive = getIsActive(item)
            const gradientClass =
              item.gradient === 'art'
                ? 'desktop-link-gradient-art'
                : item.gradient === 'match'
                  ? 'desktop-link-gradient-match'
                  : ''
            return (
              <Link
                key={item.key}
                to={hrefFor(item)}
                className={`desktop-nav-link ${gradientClass} ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={onMenuLinkClick(item)}
              >
                {t(item.key)}
              </Link>
            )
          })}
        </div>

        {/* Center Home Ghost Button (mobile only; not rendered from 1024px upwards) */}
        {!isDesktop && (
          <button
            className="center-home-btn"
            aria-label={t('aria.go_home')}
            onClick={() => {
              if (scrollTimeoutRef.current) {
                clearTimeout(scrollTimeoutRef.current)
                scrollTimeoutRef.current = null
              }
              pendingSectionRef.current = null
              currentScrollTargetRef.current = null

              if (strippedPath === '/home') {
                smoothScrollTo(0)
              } else {
                navigate(`/${lang}/home`)
                setTimeout(() => {
                  smoothScrollTo(0)
                }, 100)
              }
            }}
          />
        )}

        {/* Language Selector on the right */}
        <div className="language-selector" role="group" aria-label={t('aria.language_selector')}>
          <div className="language-options">
            {languages.map(lang => (
              <Link
                key={lang.code}
                /* The clean URL, as in the canonical and hreflang tags. Not
                   location.search: the prerender loads every page with
                   ?prerender=1 and would bake it into the static HTML. A click
                   still keeps the query (handleLanguageChange). */
                to={`/${lang.code}${strippedPath}`}
                hrefLang={hrefLangFor(lang.code)}
                className={`language-option tap-44 ${selectedLanguage === lang.code ? 'active' : ''}`}
                onClick={event => {
                  if (!isPlainLeftClick(event)) return
                  event.preventDefault()
                  handleLanguageChange(lang.code)
                }}
                // Include the visible code ("dk") so the accessible name matches
                // the label text (WCAG 2.5.3 label-content-name-mismatch).
                aria-label={`${t('aria.select_language').replace('{language}', lang.name)} (${lang.code.toLowerCase()})`}
              >
                <span className="lang-text">{lang.code.toLowerCase()}</span>
                <span className="underline"></span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div
        ref={menuOverlayRef}
        className={`menu-overlay ${isMenuOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t('aria.menu')}
        aria-hidden={!isMenuOpen}
        // The focus trap parks focus on the dialog itself rather than on the
        // first menu entry, which would otherwise show its focus ring on tap.
        tabIndex={-1}
      >
        <div className="menu-overlay-inner">
          <ul className="menu-overlay-list">
            {menuItems.map(item => {
              const isActive = getIsActive(item)
              const gradientClass =
                item.gradient === 'art'
                  ? 'gradient-text'
                  : item.gradient === 'match'
                    ? 'gradient-text-match'
                    : ''
              return (
                <li key={item.key} className="menu-overlay-item">
                  <Link
                    to={hrefFor(item)}
                    className={`menu-overlay-link tap-44 ${gradientClass} ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={onMenuLinkClick(item)}
                  >
                    {t(item.key)}
                  </Link>
                </li>
              )
            })}
          </ul>
          <div className="menu-overlay-vertical-title" aria-hidden="true">
            <span className="vertical-title-text">PAOLO.DESIGN</span>
          </div>
        </div>
      </div>
    </nav>
  )
})

Navbar.displayName = 'Navbar'

export default Navbar
