import { useState, useCallback, memo } from 'react'
import LogoButton from './LogoButton'
import NavLinks from './NavLinks'
import './Navigation.css'

const Navigation = memo(() => {
  const [isExpanded, setIsExpanded] = useState(false)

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
    <nav className="navigation">
      <div className={`nav-container ${isExpanded ? 'expanded' : ''}`}>
        <LogoButton isExpanded={isExpanded} onToggle={handleToggle} />
        <NavLinks isExpanded={isExpanded} onLinkClick={handleLinkClick} />
      </div>
    </nav>
  )
})

Navigation.displayName = 'Navigation'

export default Navigation
