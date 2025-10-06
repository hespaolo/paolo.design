import { memo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import './NavLinks.css'

interface NavLinksProps {
  isExpanded: boolean
  onLinkClick: () => void
  pageType?: string
}

const NavLinks = memo(({ isExpanded, onLinkClick, pageType = '' }: NavLinksProps) => {
  const location = useLocation()

  return (
    <div className={`nav-links ${isExpanded ? 'expanded' : ''} ${pageType}`}>
      <Link 
        to="/home" 
        className={`nav-link ${location.pathname === '/home' ? 'active' : ''} ${pageType}`}
        onClick={onLinkClick}
      >
        PAOLO.DESIGN
      </Link>
      <Link 
        to="/match" 
        className={`nav-link ${location.pathname === '/match' ? 'active' : ''} ${pageType}`}
        onClick={onLinkClick}
      >
        do we match
      </Link>
      <Link 
        to="/world" 
        className={`nav-link ${location.pathname === '/world' ? 'active' : ''} ${pageType}`}
        onClick={onLinkClick}
      >
        My World
      </Link>
    </div>
  )
})

NavLinks.displayName = 'NavLinks'

export default NavLinks
