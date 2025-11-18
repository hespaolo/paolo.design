import { memo } from 'react'
import SwipeTinder, { type SwipeItem } from '../components/SwipeTinder'

const Match = memo(() => {
  const items: SwipeItem[] = [
    { 
      id: 1, 
      title: 'Alex, 28', 
      subtitle: 'Designer', 
      imageUrls: [
        'https://picsum.photos/id/1011/800/1200',
        'https://picsum.photos/id/1018/800/1200',
        'https://picsum.photos/id/1020/800/1200',
        'https://picsum.photos/id/1025/800/1200'
      ]
    },
    { 
      id: 2, 
      title: 'Sam, 31', 
      subtitle: 'Engineer', 
      imageUrls: [
        'https://picsum.photos/id/1012/800/1200',
        'https://picsum.photos/id/1019/800/1200',
        'https://picsum.photos/id/1021/800/1200'
      ]
    },
    { 
      id: 3, 
      title: 'Jamie, 26', 
      subtitle: 'Artist', 
      imageUrls: [
        'https://picsum.photos/id/1015/800/1200',
        'https://picsum.photos/id/1022/800/1200',
        'https://picsum.photos/id/1026/800/1200',
        'https://picsum.photos/id/1035/800/1200',
        'https://picsum.photos/id/1039/800/1200'
      ]
    },
    { 
      id: 4, 
      title: 'Taylor, 29', 
      subtitle: 'Chef', 
      imageUrls: [
        'https://picsum.photos/id/1016/800/1200',
        'https://picsum.photos/id/1023/800/1200'
      ]
    },
  ]

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#fff', position: 'relative' }}>
      <SwipeTinder
        items={items}
        onSwipeLeft={() => {}}
        onSwipeRight={() => {}}
      />
    </div>
  )
})

Match.displayName = 'Match'

export default Match
