import { memo } from 'react'
import { useLocation } from 'react-router-dom'
import LogoButton from './LogoButton'
import './Navigation.css'

const Navigation = memo(() => {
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

  

  return (
    <nav className="navigation" aria-label="Primary">
      <div className={`nav-container ${pageType}`}>
        <LogoButton 
          
        />
      </div>
    </nav>
  )
})

Navigation.displayName = 'Navigation'

export default Navigation
