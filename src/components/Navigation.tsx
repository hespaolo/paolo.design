import { memo, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import LogoButton from './LogoButton'
import './Navigation.css'

const Navigation = memo(() => {
  const location = useLocation()
  const [hidden, setHidden] = useState(false)
  const [lastY, setLastY] = useState(0)
  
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

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop
      if (y > lastY + 4) {
        setHidden(true)
      } else if (y < lastY - 4) {
        setHidden(false)
      }
      setLastY(y)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [lastY])

  

  return (
    <nav className={`navigation ${hidden ? 'hidden' : ''}`} aria-label="Primary">
      <div className={`nav-container ${pageType}`}>
        <LogoButton 
          
        />
      </div>
    </nav>
  )
})

Navigation.displayName = 'Navigation'

export default Navigation
