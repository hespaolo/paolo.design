import { memo, useState, useMemo, useEffect, useCallback } from 'react'
import SwipeTinder, { type SwipeItem } from '../components/match/SwipeTinder'
import ExpandedProjectView from '../components/match/ExpandedProjectView'
import { useI18n } from '../i18n'
import { useExpansion } from '../contexts/ExpansionContext'
import matchItemsData from '../data/matchItems.json'
import tokens from '../utils/designTokens'

interface MatchItemData {
  id: number
  year: number
  company: string
  companyLink: string
  imageUrls: string[]
}

const Match = memo(() => {
  const [expandedProject, setExpandedProject] = useState<SwipeItem | null>(null)
  const { setIsExpanded } = useExpansion()
  const { t } = useI18n()

  // Add body class for match page styling and block iOS Safari scroll
  useEffect(() => {
    document.body.classList.add('match-page')
    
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
    return (matchItemsData as MatchItemData[]).map((itemData) => {
      const itemId = itemData.id.toString()
      const technologies = getArrayFromTranslations(`match.items.${itemId}.projectDetails.technologies`)
      const achievements = getArrayFromTranslations(`match.items.${itemId}.projectDetails.achievements`)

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
        }
      }
    })
  }, [t, getArrayFromTranslations])

  return (
    <div 
      id="match-page-container"
      style={{ 
        width: '100vw', 
        height: '99dvh', 
        background: tokens.color.semantic.background.match.page, 
        position: 'relative',
        overflow: 'hidden'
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
    </div>
  )
})

Match.displayName = 'Match'

export default Match
