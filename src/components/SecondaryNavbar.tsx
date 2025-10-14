import { useState, useCallback, memo } from 'react'
import { useLocation } from 'react-router-dom'
import './SecondaryNavbar.css'

const SecondaryNavbar = memo(() => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState('EN')
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false)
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

  const handleLanguageChange = useCallback((language: string) => {
    setSelectedLanguage(language)
    setIsLanguageDropdownOpen(false)
  }, [])

  const languages = [
    { code: 'EN', name: 'English' },
    { code: 'ES', name: 'Español' },
    { code: 'FR', name: 'Français' },
    { code: 'DE', name: 'Deutsch' },
    { code: 'IT', name: 'Italiano' }
  ]

  return (
    <nav className={`secondary-navbar ${pageType}`}>
      <div className="secondary-nav-container">
        {/* Menu Toggle on the left */}
        <button 
          className="menu-toggle"
          onClick={handleMenuToggle}
          aria-label="Toggle menu"
        >
          <div className={`hamburger ${isMenuOpen ? 'open' : ''}`}>
            <span></span>
            <div className="menu-text">Menu</div>
            <span></span>
          </div>
        </button>

        {/* Language Selector on the right */}
        <div className="language-selector">
          <button 
            className="language-button"
            onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
            aria-label="Select language"
          >
            <span className="language-code">{selectedLanguage}</span>
            <svg 
              className={`dropdown-arrow ${isLanguageDropdownOpen ? 'open' : ''}`}
              width="12" 
              height="8" 
              viewBox="0 0 12 8" 
              fill="none"
            >
              <path 
                d="M1 1.5L6 6.5L11 1.5" 
                stroke="currentColor" 
                strokeWidth="1.5" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              />
            </svg>
          </button>
          
          {isLanguageDropdownOpen && (
            <div className="language-dropdown">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  className={`language-option ${selectedLanguage === lang.code ? 'selected' : ''}`}
                  onClick={() => handleLanguageChange(lang.code)}
                >
                  <span className="language-code">{lang.code}</span>
                  <span className="language-name">{lang.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </nav>
  )
})

SecondaryNavbar.displayName = 'SecondaryNavbar'

export default SecondaryNavbar
