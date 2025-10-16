import { useState, useCallback, memo, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import './SecondaryNavbar.css'

const SecondaryNavbar = memo(() => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState('EN')
  const location = useLocation()
  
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

  const menuLinks = [
    'Home',
    'About',
    'Websites',
    'Contacts & CV',
    'My World',
    'Do we Match?'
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
            {menuLinks.map((label) => (
              <li key={label} className="menu-overlay-item">
                <button className="menu-overlay-link" onClick={() => setIsMenuOpen(false)}>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  )
})

SecondaryNavbar.displayName = 'SecondaryNavbar'

export default SecondaryNavbar
