import { useState, useCallback, memo } from 'react'
import { useLocation } from 'react-router-dom'
import LogoButton from './LogoButton'
import NavLinks from './NavLinks'
import './Navigation.css'

const Navigation = memo(() => {
  const [isExpanded, setIsExpanded] = useState(false)
  const location = useLocation()
  
  // Determine page type
  const getPageType = () => {
    switch (location.pathname) {
      case '/home': return 'home-page'
      case '/match': return 'match-page'
      case '/world': return 'world-page'
      default: return ''
    }
  }
  
  const pageType = getPageType()

  const handleToggle = useCallback(() => {
    setIsExpanded(prev => !prev)
  }, [])

  const handleLinkClick = useCallback(() => {
    setIsExpanded(false)
    // Add a small delay to ensure smooth transition
    setTimeout(() => {
      // Force a re-render to ensure navigation state is properly updated
      window.dispatchEvent(new Event('resize'))
    }, 100)
  }, [])

  return (
    <nav className="navigation" aria-label="Primary">
      <div className={`nav-container ${isExpanded ? 'expanded' : ''} ${pageType}`}>
        <LogoButton 
          isExpanded={isExpanded} 
          onToggle={handleToggle} 
          pageType={pageType}
        />
        <NavLinks isExpanded={isExpanded} onLinkClick={handleLinkClick} pageType={pageType} />
      </div>
    </nav>
  )
})

Navigation.displayName = 'Navigation'

export default Navigation
