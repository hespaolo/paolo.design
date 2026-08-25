import { memo, useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import SwipeTinder from '../components/match/SwipeTinder'
import ExpandedProjectView from '../components/match/ExpandedProjectView'
import MatchTutorial from '../components/match/MatchTutorial'
import type { ExpandOrigin, SwipeItem } from '../components/match/types'
import { useI18n } from '../i18n'
import { useExpansion } from '../contexts/ExpansionContext'
import { useMatchPageEffects } from '../hooks/useMatchPageEffects'
import { useRoutePageState } from '../hooks/useRoutePageState'
import { buildMatchItems, type MatchItemData } from '../utils/buildSwipeItem'
import { trackSwipe } from '../utils/analytics'
import matchItemsData from '../data/matchItems.json'
import Seo from '../components/seo/Seo'
import './Match.css'

const Match = memo(() => {
  const [expandedProject, setExpandedProject] = useState<SwipeItem | null>(null)
  const [expandOrigin, setExpandOrigin] = useState<ExpandOrigin | null>(null)
  const { setIsExpanded } = useExpansion()
  const { t } = useI18n()
  const { location, standalone } = useRoutePageState()

  useMatchPageEffects(`${location.pathname}${location.search}`)

  useEffect(() => {
    setIsExpanded(expandedProject !== null)
  }, [expandedProject, setIsExpanded])

  const items = useMemo(
    () => buildMatchItems(matchItemsData as MatchItemData[], t, standalone),
    [t, standalone],
  )

  return (
    <div
      id="match-page-container"
      data-darkreader-mode="disabled"
      data-theme="light"
      style={{
        width: '100%',
        height: '100dvh',
        overflow: 'hidden',
        colorScheme: 'light only',
      }}
    >
      <Seo routeKey="match" />
      {/* The page is a full-screen swipe deck with nowhere to put a visible
          heading, so it had none at all: no <h1>, on an indexed route. A
          screen reader landing here had no idea what the page was, and a
          crawler had a title and no heading to match it. */}
      <h1 className="sr-only">{t('match.heading')}</h1>
      <SwipeTinder
        items={items}
        onSwipeLeft={item => trackSwipe('left', item)}
        onSwipeRight={item => trackSwipe('right', item)}
        onExpand={(item, origin) => {
          setExpandOrigin(origin)
          setExpandedProject(item)
        }}
      />
      {/* AnimatePresence has to sit here, around the conditional: inside the
          component it never saw the child leave, so the exit path never ran
          and the detail view just vanished. */}
      <AnimatePresence>
        {expandedProject && (
          <ExpandedProjectView
            key={expandedProject.id}
            project={expandedProject}
            origin={expandOrigin}
            onClose={() => setExpandedProject(null)}
          />
        )}
      </AnimatePresence>
      <MatchTutorial />
    </div>
  )
})

Match.displayName = 'Match'

export default Match
