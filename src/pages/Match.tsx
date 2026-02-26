import { memo, useState, useMemo, useEffect, useLayoutEffect, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import SwipeTinder, { type SwipeItem } from '../components/match/SwipeTinder'
import ExpandedProjectView from '../components/match/ExpandedProjectView'
import MatchTutorial from '../components/match/MatchTutorial'
import { useI18n } from '../i18n'
import { useExpansion } from '../contexts/ExpansionContext'
import matchItemsData from '../data/matchItems.json'
import './Match.css'

interface MatchItemData {
  id: number
  year: number
  showInMatch: boolean
  showInHome: boolean
  homeSection: 'websites' | 'other' | null
  category: string | null
  company: string
  companyLink: string
  imageUrls: string[]
}

const Match = memo(() => {
  const [expandedProject, setExpandedProject] = useState<SwipeItem | null>(null)
  const { setIsExpanded } = useExpansion()
  const { t } = useI18n()
  const location = useLocation()
  const standalone = new URLSearchParams(location.search).get('standalone') === 'true'

  // Scroll reset function - resets all scroll positions
  const resetScroll = useCallback(() => {
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
    // Also reset window scrollY explicitly
    if (window.scrollY !== 0) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
  }, [])

  // Scroll to top when navigating to match page (disable scroll position preserving)
  // Use useLayoutEffect to reset scroll before browser paints
  useLayoutEffect(() => {
    // Reset scroll position immediately and synchronously when location changes
    resetScroll()
  }, [location.pathname, resetScroll])

  // Also reset on mount and after render to catch late browser scroll restoration
  // Use requestAnimationFrame loop for tight monitoring during critical window
  useEffect(() => {
    // Reset immediately
    resetScroll()
    
    // Lock scroll position using CSS during critical window
    const originalBodyOverflow = document.body.style.overflow
    const originalHtmlOverflow = document.documentElement.style.overflow
    const originalBodyPosition = document.body.style.position
    const originalBodyTop = document.body.style.top
    const originalBodyWidth = document.body.style.width
    
    // Temporarily lock scroll using CSS (fixed position prevents scroll)
    // Reset scroll first, then lock it
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
    
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    document.body.style.position = 'fixed'
    document.body.style.top = '0'
    document.body.style.width = '100%'
    
    // Use requestAnimationFrame loop to continuously reset scroll during CSS lock window
    let rafId: number | null = null
    let startTime = performance.now()
    const cssLockDuration = 200 // Keep CSS lock for 200ms
    const monitoringDuration = 3000 // Continue monitoring for 3 seconds total
    
    const enforceScrollLock = () => {
      const currentTime = performance.now()
      const elapsed = currentTime - startTime
      
      // Check and reset scroll continuously
      const currentScroll = {
        windowScrollY: window.scrollY,
        docElementScrollTop: document.documentElement.scrollTop,
        bodyScrollTop: document.body.scrollTop
      }
      
      // If scroll is non-zero, reset it immediately
      if (currentScroll.windowScrollY !== 0 || currentScroll.docElementScrollTop !== 0 || currentScroll.bodyScrollTop !== 0) {
        window.scrollTo(0, 0)
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
      }
      
      // Unlock CSS after initial window, but continue monitoring
      if (elapsed >= cssLockDuration && elapsed < cssLockDuration + 16) {
        // Restore CSS properties after lock period
        document.body.style.overflow = originalBodyOverflow
        document.documentElement.style.overflow = originalHtmlOverflow
        document.body.style.position = originalBodyPosition
        document.body.style.top = originalBodyTop
        document.body.style.width = originalBodyWidth
        // Ensure scroll is still at 0 after unlocking
        window.scrollTo(0, 0)
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
      }
      
      // Continue monitoring for the full duration
      if (elapsed < monitoringDuration) {
        rafId = requestAnimationFrame(enforceScrollLock)
      } else {
        // Final check and reset
        window.scrollTo(0, 0)
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
      }
    }
    
    // Start the requestAnimationFrame loop
    rafId = requestAnimationFrame(enforceScrollLock)
    
    // Also add periodic checkpoints using setTimeout for iOS Safari
    // These catch late scroll restorations that might not trigger scroll events
    const checkpointTimes = [500, 1000, 1500, 2000, 2500, 3000]
    const checkpointTimeouts = checkpointTimes.map(time => {
      return setTimeout(() => {
        const currentScroll = {
          windowScrollY: window.scrollY,
          docElementScrollTop: document.documentElement.scrollTop,
          bodyScrollTop: document.body.scrollTop
        }
        
        if (currentScroll.windowScrollY !== 0 || currentScroll.docElementScrollTop !== 0 || currentScroll.bodyScrollTop !== 0) {
          resetScroll()
        }
      }, time)
    })
    
    // Also add scroll event listener as persistent backup (stays active for component lifetime)
    const handleScroll = () => {
      const currentScroll = {
        windowScrollY: window.scrollY,
        docElementScrollTop: document.documentElement.scrollTop,
        bodyScrollTop: document.body.scrollTop
      }
      
      if (currentScroll.windowScrollY !== 0 || currentScroll.docElementScrollTop !== 0 || currentScroll.bodyScrollTop !== 0) {
        window.scrollTo(0, 0)
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
        // Also prevent default on iOS Safari if possible
        return false
      }
    }
    
    // Use both passive and non-passive listeners for better coverage
    window.addEventListener('scroll', handleScroll, { passive: false, capture: true })
    // Also add touchmove prevention specifically for iOS Safari
    const handleTouchMove = (e: TouchEvent) => {
      // Only prevent if we're trying to scroll the window (not inside scrollable elements)
      const target = e.target as HTMLElement
      const scrollableParent = target.closest('[data-scrollable="true"]')
      if (!scrollableParent && (window.scrollY !== 0 || document.documentElement.scrollTop !== 0)) {
        e.preventDefault()
        window.scrollTo(0, 0)
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
      }
    }
    window.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true })
    
    return () => {
      // Cleanup: restore CSS, cancel animation frame, and clear timeouts
      if (rafId !== null) {
        cancelAnimationFrame(rafId)
      }
      checkpointTimeouts.forEach(timeout => clearTimeout(timeout))
      document.body.style.overflow = originalBodyOverflow
      document.documentElement.style.overflow = originalHtmlOverflow
      document.body.style.position = originalBodyPosition
      document.body.style.top = originalBodyTop
      document.body.style.width = originalBodyWidth
      window.removeEventListener('scroll', handleScroll, { capture: true })
      window.removeEventListener('touchmove', handleTouchMove, { capture: true })
    }
  }, [location.pathname, resetScroll])
  
  // Monitor scroll position changes aggressively after mount to detect late restorations
  useEffect(() => {
    // Monitor scroll position changes aggressively after mount to detect late restorations
    let scrollCheckCount = 0
    let monitorInterval: ReturnType<typeof setInterval> | null = null
    
    const checkScroll = () => {
      const currentScroll = {
        windowScrollY: window.scrollY,
        docElementScrollTop: document.documentElement.scrollTop,
        bodyScrollTop: document.body.scrollTop
      }
      
      // Only log if scroll position is non-zero (unexpected)
      if (currentScroll.windowScrollY !== 0 || currentScroll.docElementScrollTop !== 0 || currentScroll.bodyScrollTop !== 0) {
        // Reset again if we detect unexpected scroll
        resetScroll()
      }
      
      scrollCheckCount++
      
      // Stop monitoring after 200ms (20 checks at 10ms intervals)
      if (scrollCheckCount >= 20) {
        if (monitorInterval) {
          clearInterval(monitorInterval)
          monitorInterval = null
        }
      }
    }
    
    // Start monitoring immediately and check every 10ms (aggressive polling)
    monitorInterval = setInterval(checkScroll, 10)
    
    // Also do an immediate check
    checkScroll()
    
    return () => {
      if (monitorInterval) {
        clearInterval(monitorInterval)
      }
    }
  }, [location.pathname, resetScroll])

  // Add body class for match page styling, block iOS Safari scroll, and block dark mode
  useEffect(() => {
    document.body.classList.add('match-page')
    
    // Block dark mode on match page
    document.documentElement.setAttribute('data-darkreader-mode', 'disabled')
    document.documentElement.style.colorScheme = 'light only'
    
    // Prevent touchmove on document for iOS Safari
    const preventScroll = (e: TouchEvent) => {
      // Allow scrolling inside scrollable elements
      const target = e.target as HTMLElement
      const scrollableParent = target.closest('[data-scrollable="true"]')
      
      // If inside a scrollable container, allow the scroll
      if (scrollableParent) {
        return
      }
      
      e.preventDefault()
    }
    
    document.addEventListener('touchmove', preventScroll, { passive: false })
    
    return () => {
      document.body.classList.remove('match-page')
      document.removeEventListener('touchmove', preventScroll)
      // Reset dark mode blocking when leaving match page
      document.documentElement.removeAttribute('data-darkreader-mode')
      document.documentElement.style.colorScheme = ''
    }
  }, [])

  // Update expansion context when project is expanded/collapsed
  useEffect(() => {
    setIsExpanded(expandedProject !== null)
  }, [expandedProject, setIsExpanded])

  // Helper function to collect array items from translations
  const getArrayFromTranslations = useCallback((baseKey: string, maxItems: number = 10): string[] => {
    const items: string[] = []
    for (let i = 0; i < maxItems; i++) {
      const key = `${baseKey}.${i}`
      const value = t(key)
      // If translation key not found, stop collecting
      if (value === key) break
      items.push(value)
    }
    return items
  }, [t])

  const items: SwipeItem[] = useMemo(() => {
    return (matchItemsData as MatchItemData[])
      .filter((itemData) => itemData.showInMatch || (standalone && itemData.id === 1))
      .map((itemData) => {
      const itemId = itemData.id.toString()
      const technologies = getArrayFromTranslations(`match.items.${itemId}.projectDetails.technologies`)
      const achievements = getArrayFromTranslations(`match.items.${itemId}.projectDetails.achievements`)
      const hobbies = getArrayFromTranslations(`match.items.${itemId}.projectDetails.hobbies`)

      return {
        id: itemData.id,
        title: t(`match.items.${itemId}.title`),
        subtitle: t(`match.items.${itemId}.subtitle`),
        year: itemData.year,
        company: itemData.company,
        companyLink: itemData.companyLink,
        imageUrls: itemData.imageUrls,
        projectDetails: {
          description: t(`match.items.${itemId}.projectDetails.description`),
          role: t(`match.items.${itemId}.projectDetails.role`),
          technologies: technologies.length > 0 ? technologies : undefined,
          achievements: achievements.length > 0 ? achievements : undefined,
          hobbies: hobbies.length > 0 ? hobbies : undefined,
        }
      }
    })
  }, [t, getArrayFromTranslations, standalone])

  return (
    <div 
      id="match-page-container"
      data-darkreader-mode="disabled"
      data-theme="light"
      style={{ 
        width: '100vw', 
        height: '100dvh', 
    
        overflow: 'hidden',
        colorScheme: 'light only'
      }}
    >
      <SwipeTinder
        items={items}
        onSwipeLeft={() => {}}
        onSwipeRight={() => {}}
        onExpand={(item) => setExpandedProject(item)}
      />
      <ExpandedProjectView 
        project={expandedProject} 
        onClose={() => setExpandedProject(null)} 
      />
      <MatchTutorial />
    </div>
  )
})

Match.displayName = 'Match'

export default Match
