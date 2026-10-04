import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { preloadImage } from '../../utils/preload'
import SwipeControls from './SwipeControls'
import SwipeDraggableCard, { type SwipeDeckHandle } from './SwipeDraggableCard'
import MatchFinale from './MatchFinale'
import type { ExpandOrigin, SwipeItem } from './types'

interface SwipeTinderProps {
  items: SwipeItem[]
  onSwipeLeft?: (item: SwipeItem) => void
  onSwipeRight?: (item: SwipeItem) => void
  onExpand?: (item: SwipeItem, origin: ExpandOrigin) => void
  threshold?: number
  stackSize?: number
  className?: string
}

const SwipeTinder = memo(
  ({
    items,
    onSwipeLeft,
    onSwipeRight,
    onExpand,
    threshold,
    stackSize = 3,
    className = '',
  }: SwipeTinderProps) => {
    const [index, setIndex] = useState(0)
    // Direction of every swipe so far; popped on go-back so the like count stays honest
    const [swipeHistory, setSwipeHistory] = useState<Array<'left' | 'right'>>([])
    const [effectiveThreshold, setEffectiveThreshold] = useState<number>(threshold ?? 200)
    const canSwipe = index < items.length
    const stack = useMemo(() => items.slice(index, index + stackSize), [index, items, stackSize])
    const containerRef = useRef<HTMLDivElement | null>(null)
    // The buttons and the arrow keys throw the card the same way a flick
    // does, instead of swapping it out with no motion at all.
    const deckRef = useRef<SwipeDeckHandle | null>(null)

    useEffect(() => {
      const preloadCardImages = async () => {
        const currentCard = items[index]
        const nextCard = items[index + 1]

        const firstImage = (card?: SwipeItem) =>
          card?.matchImageUrls?.[0] || card?.imageUrls?.[0] || card?.imageUrl
        const currentFirstImage = firstImage(currentCard)
        const nextFirstImage = firstImage(nextCard)

        if (currentFirstImage) {
          await preloadImage(currentFirstImage)
        }

        if (nextFirstImage) {
          preloadImage(nextFirstImage).catch(() => {})
        }
      }

      preloadCardImages()
    }, [index, items])

    useEffect(() => {
      const element = containerRef.current
      if (!element) return

      const resizeObserver = new ResizeObserver(entries => {
        for (const entry of entries) {
          const dynamicThreshold = Math.max(
            150,
            Math.min(300, Math.round(entry.contentRect.width * 0.4)),
          )
          setEffectiveThreshold(typeof threshold === 'number' ? threshold : dynamicThreshold)
        }
      })

      resizeObserver.observe(element)
      return () => resizeObserver.disconnect()
    }, [threshold])

    const handleSwipe = useCallback(
      (direction: 'left' | 'right') => {
        if (!canSwipe) return

        const item = items[index]
        if (direction === 'right') {
          onSwipeRight?.(item)
        } else {
          onSwipeLeft?.(item)
        }

        setSwipeHistory(previous => [...previous, direction])
        setIndex(previous => previous + 1)
      },
      [canSwipe, index, items, onSwipeLeft, onSwipeRight],
    )

    const handleGoBack = useCallback(() => {
      if (index > 0) {
        setSwipeHistory(previous => previous.slice(0, -1))
        setIndex(previous => previous - 1)
      }
    }, [index])

    const throwCard = useCallback(
      (direction: 'left' | 'right') => {
        if (!canSwipe) return
        if (deckRef.current) deckRef.current.swipe(direction)
        else handleSwipe(direction)
      },
      [canSwipe, handleSwipe],
    )

    useEffect(() => {
      const onKey = (event: KeyboardEvent) => {
        if (!canSwipe) return

        if (event.key === 'ArrowRight') throwCard('right')
        if (event.key === 'ArrowLeft') throwCard('left')
      }

      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }, [canSwipe, throwCard])

    return (
      <div
        id="swipe-tinder-container"
        className={`relative w-full h-full ${className}`}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--dt-spacing-4)',
          paddingTop: 'var(--dt-spacing-18)',
          paddingBottom: 'var(--dt-spacing-5)',
        }}
      >
        <div
          id="swipe-tinder-card-wrapper"
          className="flex justify-center items-center md:px-0"
          style={{
            flex: 1,
            minHeight: 0,
            // The card below sizes itself from this box in both directions.
            containerType: 'size',
          }}
        >
          <div
            id="swipe-tinder-stack-container"
            ref={containerRef}
            className="relative mx-auto"
            style={{
              // 2:3 at every size, the shape of the match images: as wide as
              // the box allows, or two thirds of its height when that is less.
              // It used to be 3:4 by height and narrowed on tall phones, down
              // to 0.53, so no picture fitted everywhere.
              width: 'min(100cqw, 100cqh * 2 / 3)',
              aspectRatio: '2/3',
            }}
          >
            {stack.slice(0, 1).map(item => (
              <SwipeDraggableCard
                key={item.id}
                ref={deckRef}
                item={item}
                onSwipeLeft={() => handleSwipe('left')}
                onSwipeRight={() => handleSwipe('right')}
                onExpand={origin => onExpand?.(item, origin)}
                effectiveThreshold={effectiveThreshold}
              />
            ))}
          </div>
        </div>

        {canSwipe ? (
          <SwipeControls
            canGoBack={index > 0}
            onGoBack={handleGoBack}
            onSwipeLeft={() => throwCard('left')}
            onSwipeRight={() => throwCard('right')}
          />
        ) : (
          <MatchFinale
            likedCount={swipeHistory.filter(direction => direction === 'right').length}
            totalCount={items.length}
          />
        )}
      </div>
    )
  },
)

SwipeTinder.displayName = 'SwipeTinder'

export type { SwipeItem }
export default SwipeTinder
