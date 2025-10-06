import { useState } from 'react'
import LogoButton from './LogoButton'
import NavLinks from './NavLinks'
import './Navigation.css'

export default function Navigation() {
  const [isExpanded, setIsExpanded] = useState(false)

  const handleToggle = () => {
    console.log('Navigation: Toggling from', isExpanded, 'to', !isExpanded)
    setIsExpanded(prev => {
      const newState = !prev
      console.log('Navigation: State updated to', newState)
      return newState
    })
  }

  const handleLinkClick = () => {
    console.log('Navigation: Link clicked, closing navigation')
    setIsExpanded(false)
  }

  return (
    <nav className="navigation">
      <div className={`nav-container ${isExpanded ? 'expanded' : ''}`}>
        <LogoButton isExpanded={isExpanded} onToggle={handleToggle} />
        <NavLinks isExpanded={isExpanded} onLinkClick={handleLinkClick} />
      </div>
      {/* Debug info */}
      <div style={{ 
        position: 'fixed', 
        top: '100px', 
        left: '20px', 
        color: 'white', 
        background: 'rgba(0,0,0,0.8)', 
        padding: '10px', 
        zIndex: 9999,
        borderRadius: '5px'
      }}>
        <div>State: {isExpanded ? 'Expanded' : 'Collapsed'}</div>
        <div>Container class: {isExpanded ? 'nav-container expanded' : 'nav-container'}</div>
      </div>
    </nav>
  )
}
