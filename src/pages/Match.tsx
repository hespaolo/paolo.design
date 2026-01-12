import { memo, useState, useMemo, useEffect, useCallback } from 'react'
import SwipeTinder, { type SwipeItem } from '../components/match/SwipeTinder'
import ExpandedProjectView from '../components/match/ExpandedProjectView'
import MatchTutorial from '../components/match/MatchTutorial'
import { useI18n } from '../i18n'
import { useExpansion } from '../contexts/ExpansionContext'
import matchItemsData from '../data/matchItems.json'
import tokens from '../utils/designTokens'
import './Match.css'

interface MatchItemData {
  id: number
  year: number
  disabled?: boolean
  company: string
  companyLink: string
  imageUrls: string[]
}

const Match = memo(() => {
  const [expandedProject, setExpandedProject] = useState<SwipeItem | null>(null)
  const { setIsExpanded } = useExpansion()
  const { t } = useI18n()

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
      .filter((itemData) => !itemData.disabled)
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
  }, [t, getArrayFromTranslations])

  return (
    <div 
      id="match-page-container"
      data-darkreader-mode="disabled"
      data-theme="light"
      style={{ 
        width: '100vw', 
        height: '99dvh', 
        background: tokens.color.semantic.background.match.page, 
        position: 'relative',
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
