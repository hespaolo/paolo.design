import { useState, useCallback, memo, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import './SecondaryNavbar.css'
import { useI18n } from '../../i18n'
import { useExpansion } from '../../contexts/ExpansionContext'

const SecondaryNavbar = memo(() => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const lastYRef = useRef(0)
  const [selectedLanguage, setSelectedLanguage] = useState('en')
  const location = useLocation()
  const navigate = useNavigate()
  const { t, lang, setLang, available } = useI18n()
  const { isExpanded } = useExpansion()
  const pendingSectionRef = useRef<string | null>(null)
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentScrollTargetRef = useRef<string | null>(null)
  
  const standalone = new URLSearchParams(location.search).get('standalone') === 'true'

  // Determine page type for styling
  const getPageType = () => {
    if (standalone) return 'match-page'
    switch (location.pathname) {
      case '/home': return 'home-page'
      case '/match': return 'match-page'
      case '/world': return 'world-page'
      default: return 'world-page' // 404 pages use world-page styling
    }
  }
  
  const pageType = getPageType()

  const handleMenuToggle = useCallback(() => {
    setIsMenuOpen(prev => !prev)
  }, [])

  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [isMenuOpen])

  useEffect(() => {
    // Disable scroll-based hiding on match page
    if (pageType === 'match-page') {
      setHidden(false)
      return
    }

    const onScroll = () => {
      if (isMenuOpen) return
      
      const y = window.scrollY || document.documentElement.scrollTop
      const lastY = lastYRef.current
      
      // Use requestAnimationFrame to ensure smooth transitions
      requestAnimationFrame(() => {
        if (y > lastY + 4) {
          setHidden(true)
        } else if (y < lastY - 4) {
          setHidden(false)
        }
      })
      
      lastYRef.current = y
    }
    
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isMenuOpen, pageType])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const handleLanguageChange = useCallback((languageCode: string) => {
    const code = languageCode.toLowerCase()
    setSelectedLanguage(code)
    if (code === 'en' || code === 'dk' || code === 'it') {
      setLang(code as 'en' | 'dk' | 'it')
    }
  }, [setLang])

  const languages = available.map((l) => ({ code: l, name: t(`lang.${l}`) }))

  useEffect(() => {
    setSelectedLanguage(lang)
  }, [lang])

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
          const elementPosition = rect.top
          const offsetPosition = elementPosition + window.pageYOffset - offset

          window.scrollTo({
            top: Math.max(0, offsetPosition), // Ensure non-negative
            behavior: 'smooth'
          })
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

  // Handle scrolling to section after navigation to home page
  useEffect(() => {
    if (location.pathname === '/home' && pendingSectionRef.current) {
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
  }, [location.pathname, scrollToSection])

  const menuItems: { key: string; path: string | null; sectionId?: string; gradient?: 'world' | 'match' }[] = [
    { key: 'nav.home', path: '/home' },
    { key: 'nav.about', path: null, sectionId: 'about-section' },
    { key: 'nav.websites', path: null, sectionId: 'websites-section' },
    { key: 'nav.contacts_cv', path: null, sectionId: 'contacts-section' },
    { key: 'nav.world', path: '/world', gradient: 'world' },
    { key: 'nav.do_we_match', path: '/match', gradient: 'match' }
  ]

  const handleMenuItemClick = useCallback((item: { key: string; path: string | null; sectionId?: string }) => {
    if (item.sectionId) {
      // Clear any pending timeout when a new section is clicked
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current)
        scrollTimeoutRef.current = null
      }
      
      // If we're on the home page, scroll to section immediately
      if (location.pathname === '/home') {
        // Clear pending section ref to prevent stale timeouts
        pendingSectionRef.current = null
        scrollToSection(item.sectionId)
        setIsMenuOpen(false)
      } else {
        // Navigate to home first, store section ID for scrolling after navigation
        pendingSectionRef.current = item.sectionId
        navigate('/home')
        setIsMenuOpen(false)
      }
    } else if (item.path) {
      // Clear any pending scroll when navigating to a different page
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current)
        scrollTimeoutRef.current = null
      }
      pendingSectionRef.current = null
      currentScrollTargetRef.current = null // Cancel any pending scroll operations
      navigate(item.path)
      setIsMenuOpen(false)
    } else {
      setIsMenuOpen(false)
    }
  }, [location.pathname, navigate, scrollToSection])

  return (
    <nav className={`secondary-navbar ${pageType} ${hidden || isExpanded ? 'hide-nav' : ''}`} aria-label={t('aria.secondary_nav')}>
      <div className="secondary-nav-container">
        {/* Menu Toggle on the left */}
        <button 
          className="menu-toggle"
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

        {/* Center Home Ghost Button */}
        <button
          className="center-home-btn"
          aria-label={t('aria.go_home')}
          onClick={() => {
            // Clear any pending section scrolls
            if (scrollTimeoutRef.current) {
              clearTimeout(scrollTimeoutRef.current)
              scrollTimeoutRef.current = null
            }
            pendingSectionRef.current = null
            currentScrollTargetRef.current = null
            
            if (location.pathname === '/home') {
              // If already on home page, scroll to top
              window.scrollTo({ top: 0, behavior: 'smooth' })
            } else {
              // Navigate to home page and scroll to top after navigation
              navigate('/home')
              // Use setTimeout to ensure navigation completes before scrolling
              setTimeout(() => {
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }, 100)
            }
          }}
        />

        {/* Language Selector on the right */}
        <div className="language-selector">
          <div className="language-options">
            {languages.map((lang) => (
              <button
                key={lang.code}
                className={`language-option ${selectedLanguage === lang.code ? 'active' : ''}`}
                onClick={() => handleLanguageChange(lang.code)}
                aria-label={t('aria.select_language').replace('{language}', lang.name)}
              >
                <span className="lang-text">{lang.code.toLowerCase()}</span>
                <span className="underline"></span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={`menu-overlay ${isMenuOpen ? 'open' : ''}`} role="dialog" aria-modal="true">
        <div className="menu-overlay-inner">
          <ul className="menu-overlay-list">
            {menuItems.map((item) => {
              const isActive = item.path ? location.pathname === item.path : false
              const gradientClass = item.gradient === 'world' ? 'gradient-text' : item.gradient === 'match' ? 'gradient-text-match' : ''
              return (
                <li key={item.key} className="menu-overlay-item">
                  <button
                    className={`menu-overlay-link ${gradientClass} ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleMenuItemClick(item)}
                  >
                    {t(item.key)}
                  </button>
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

SecondaryNavbar.displayName = 'SecondaryNavbar'

export default SecondaryNavbar