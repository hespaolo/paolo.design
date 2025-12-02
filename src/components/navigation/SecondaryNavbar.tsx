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
  
  // Determine page type for styling
  const getPageType = () => {
    switch (location.pathname) {
      case '/home': return 'home-page'
      case '/match': return 'match-page'
      case '/world': return 'world-page'
      default: return ''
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
    const onScroll = () => {
      if (isMenuOpen) return
      
      const y = window.scrollY || document.documentElement.scrollTop
      const lastY = lastYRef.current
      
      if (y > lastY + 4) {
        setHidden(true)
      } else if (y < lastY - 4) {
        setHidden(false)
      }
      
      lastYRef.current = y
    }
    
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isMenuOpen])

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
    const element = document.getElementById(sectionId)
    if (element) {
      const offset = 80 // Offset for navbar
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - offset

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      })
    }
  }, [])

  // Handle scrolling to section after navigation to home page
  useEffect(() => {
    if (location.pathname === '/home' && pendingSectionRef.current) {
      // Wait for DOM to update, then scroll
      const timer = setTimeout(() => {
        scrollToSection(pendingSectionRef.current!)
        pendingSectionRef.current = null
      }, 300)
      return () => clearTimeout(timer)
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
      // If we're on the home page, scroll to section immediately
      if (location.pathname === '/home') {
        scrollToSection(item.sectionId)
        setIsMenuOpen(false)
      } else {
        // Navigate to home first, store section ID for scrolling after navigation
        pendingSectionRef.current = item.sectionId
        navigate('/home')
        setIsMenuOpen(false)
      }
    } else if (item.path) {
      navigate(item.path)
      setIsMenuOpen(false)
    } else {
      setIsMenuOpen(false)
    }
  }, [location.pathname, navigate, scrollToSection])

  return (
    <nav className={`secondary-navbar ${pageType} ${hidden || isExpanded ? 'hidden' : ''}`} aria-label={t('aria.secondary_nav')}>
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
          onClick={() => navigate('/match')}
        />

        {/* Language Selector on the right */}
        <div className="language-selector">
          <div className="language-options">
            {languages.map((lang) => (
              <button
                key={lang.code}
                className={`language-option ${selectedLanguage === lang.code ? 'active' : ''}`}
                onClick={() => handleLanguageChange(lang.code)}
                aria-label={`Select ${lang.name}`}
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
