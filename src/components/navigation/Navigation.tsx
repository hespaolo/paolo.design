import { memo, useEffect, useState, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import LogoButton from './LogoButton'
import { useI18n } from '../../i18n'
import { useExpansion } from '../../contexts/ExpansionContext'
import './Navigation.css'

const Navigation = memo(() => {
  const location = useLocation()
  const { t } = useI18n()
  const { isExpanded } = useExpansion()
  const [hidden, setHidden] = useState(false)
  const lastYRef = useRef(0)
  
  const standalone = new URLSearchParams(location.search).get('standalone') === 'true'

  // Determine page type
  const getPageType = () => {
    if (standalone) return 'match-page'
    switch (location.pathname) {
      case '/home': return 'home-page'
      case '/match': return 'match-page'
      case '/world': return 'world-page'
      default: return 'world-page' // 404 pages use world-page styling
    }
  }
  
  const pageType = getPageType()

  useEffect(() => {
    // Disable scroll-based hiding on match page
    if (pageType === 'match-page') {
      setHidden(false)
      return
    }

    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop
      const lastY = lastYRef.current
      
      // Use requestAnimationFrame to ensure smooth transitions
      requestAnimationFrame(() => {
        if (y > lastY + 4) {
          setHidden(true)
        } else if (y < lastY - 4) {
          setHidden(false)
        }
      })
      
      lastYRef.current = y
    }
    
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pageType])

  

  return (
    <nav className={`navigation ${hidden || isExpanded ? 'hide-nav' : ''}`} aria-label={t('aria.primary_nav')}>
      <div className={`nav-container ${pageType}`}>
        <LogoButton 
          
        />
      </div>
    </nav>
  )
})

Navigation.displayName = 'Navigation'

export default Navigation
