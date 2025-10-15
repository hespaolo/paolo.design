import { memo } from 'react'
import SwipeTinder, { type SwipeItem } from '../components/SwipeTinder'

const Match = memo(() => {
  const items: SwipeItem[] = [
    { id: 1, title: 'Alex, 28', subtitle: 'Designer', imageUrl: 'https://picsum.photos/id/1011/800/1200' },
    { id: 2, title: 'Sam, 31', subtitle: 'Engineer', imageUrl: 'https://picsum.photos/id/1012/800/1200' },
    { id: 3, title: 'Jamie, 26', subtitle: 'Artist', imageUrl: 'https://picsum.photos/id/1015/800/1200' },
    { id: 4, title: 'Taylor, 29', subtitle: 'Chef', imageUrl: 'https://picsum.photos/id/1016/800/1200' },
  ]

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#fff', position: 'relative' }}>
      <SwipeTinder
        items={items}
        onSwipeLeft={(item) => console.log('Nope', item)}
        onSwipeRight={(item) => console.log('Like', item)}
      />
    </div>
  )
})

Match.displayName = 'Match'

export default Match
