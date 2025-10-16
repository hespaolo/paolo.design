import { useState, useCallback, memo, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import './SecondaryNavbar.css'
import { useI18n } from '../i18n'

const SecondaryNavbar = memo(() => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState('EN')
  const location = useLocation()
  const navigate = useNavigate()
  const { t } = useI18n()
  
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const handleLanguageChange = useCallback((language: string) => {
    setSelectedLanguage(language)
  }, [])

  const languages = [
    { code: 'IT', name: 'Italiano' },
    { code: 'EN', name: 'English' },
    { code: 'DK', name: 'Dansk' }
  ]

  const menuItems: { key: string; path: string | null; gradient?: 'world' | 'match' }[] = [
    { key: 'nav.home', path: '/home' },
    { key: 'nav.about', path: null },
    { key: 'nav.websites', path: null },
    { key: 'nav.contacts_cv', path: null },
    { key: 'nav.world', path: '/world', gradient: 'world' },
    { key: 'nav.do_we_match', path: '/match', gradient: 'match' }
  ]

  return (
    <nav className={`secondary-navbar ${pageType}`} aria-label="Secondary">
      <div className="secondary-nav-container">
        {/* Menu Toggle on the left */}
        <button 
          className="menu-toggle"
          onClick={handleMenuToggle}
          aria-label="Toggle menu"
          aria-expanded={isMenuOpen}
        >
          <div className={`hamburger ${isMenuOpen ? 'open' : ''}`}>
            <span></span>
            <p className="menu-text">Menu</p>
            <span></span>
          </div>
        </button>

        {/* Center Home Ghost Button */}
        <button
          className="center-home-btn"
          aria-label="Go to home"
          onClick={() => navigate('/home')}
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
                    onClick={() => {
                      if (item.path) navigate(item.path)
                      setIsMenuOpen(false)
                    }}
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
