import { Link, useLocation } from 'react-router-dom'
import './NavLinks.css'

interface NavLinksProps {
  isExpanded: boolean
  onLinkClick: () => void
}

export default function NavLinks({ isExpanded, onLinkClick }: NavLinksProps) {
  const location = useLocation()

  console.log('NavLinks: Rendering with isExpanded:', isExpanded)

  return (
    <div className={`nav-links ${isExpanded ? 'expanded' : ''}`}>
      <div style={{ color: 'red', fontSize: '12px', position: 'absolute', top: '-20px' }}>
        NavLinks: {isExpanded ? 'EXPANDED' : 'collapsed'}
      </div>
      <Link 
        to="/home" 
        className={`nav-link ${location.pathname === '/home' ? 'active' : ''}`}
        onClick={onLinkClick}
      >
        PAOLO.DESIGN
      </Link>
      <Link 
        to="/match" 
        className={`nav-link ${location.pathname === '/match' ? 'active' : ''}`}
        onClick={onLinkClick}
      >
        do we match
      </Link>
      <Link 
        to="/world" 
        className={`nav-link ${location.pathname === '/world' ? 'active' : ''}`}
        onClick={onLinkClick}
      >
        My World
      </Link>
    </div>
  )
}
