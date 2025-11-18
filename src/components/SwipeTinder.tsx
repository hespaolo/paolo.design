import { memo, useCallback, useMemo, useRef, useState, useEffect } from 'react'
import { motion, useMotionValue, useTransform, useSpring, type PanInfo } from 'framer-motion'

export interface SwipeItem {
  id: string | number
  title: string
  imageUrl: string
  subtitle?: string
  description?: string
}

interface SwipeTinderProps {
  items: SwipeItem[]
  onSwipeLeft?: (item: SwipeItem) => void
  onSwipeRight?: (item: SwipeItem) => void
  threshold?: number
  stackSize?: number
  className?: string
}

const Card = memo(({ item }: { item: SwipeItem }) => {
  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden border-stroke border-stroke shadow-[0_8px_30px_rgba(0,0,0,0.12)] bg-white pointer-events-none">
      <img
        src={item.imageUrl}
        alt={item.title}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        draggable={false}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/0 to-black/0 pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 p-4 text-white pointer-events-none">
        <div className="text-lg font-semibold drop-shadow-sm">{item.title}</div>
        {item.subtitle && <div className="text-sm opacity-90">{item.subtitle}</div>}
        {item.description && <div className="text-xs opacity-80 mt-1">{item.description}</div>}
      </div>
    </div>
  )
})

Card.displayName = 'Card'

const SwipeTinder = memo(({ items, onSwipeLeft, onSwipeRight, threshold, stackSize = 3, className = '' }: SwipeTinderProps) => {
  const [index, setIndex] = useState(0)
  const canSwipe = index < items.length
  const stack = useMemo(() => items.slice(index, index + stackSize), [items, index, stackSize])

  const x = useMotionValue(0)
  const rotate = useTransform(x, [-300, 0, 300], [-18, 0, 18])
  const opacityLike = useTransform(x, [0, 120], [0, 1])
  const opacityNope = useTransform(x, [-120, 0], [1, 0])
  
  // Use spring for smooth animation
  const springConfig = { damping: 20, stiffness: 300 }
  const xSpring = useSpring(x, springConfig)

  const inFlight = useRef(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [effectiveThreshold, setEffectiveThreshold] = useState<number>(threshold ?? 120)

  // Measure container to adapt threshold to width (approx 25% of width)
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const w = entry.contentRect.width
        const dynamic = Math.max(80, Math.min(220, Math.round(w * 0.25)))
        setEffectiveThreshold(typeof threshold === 'number' ? threshold : dynamic)
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [threshold])

  useEffect(() => {
    // reset motion when index changes
    x.set(0)
  }, [index, x])

  const handleSwipe = useCallback((dir: 'left' | 'right') => {
    if (!canSwipe || inFlight.current) return
    inFlight.current = true
    const item = items[index]

    const to = dir === 'right' ? 1000 : -1000
    
    // Animate out
    x.set(to)

    setTimeout(() => {
      if (dir === 'right') onSwipeRight?.(item)
      else onSwipeLeft?.(item)
      setIndex(prev => prev + 1)
      inFlight.current = false
    }, 300)
  }, [canSwipe, index, items, onSwipeLeft, onSwipeRight, x])

  const onDragEnd = useCallback((_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (inFlight.current) return
    
    const offsetX = info.offset.x
    const velocityX = info.velocity.x
    
    // Velocity-based and distance-based decision
    if (velocityX > 500 || offsetX > effectiveThreshold) {
      return handleSwipe('right')
    }
    if (velocityX < -500 || offsetX < -effectiveThreshold) {
      return handleSwipe('left')
    }
    
    // snap back
    x.set(0)
  }, [handleSwipe, effectiveThreshold, x])

  // Basic keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!canSwipe || inFlight.current) return
      if (e.key === 'ArrowRight') handleSwipe('right')
      if (e.key === 'ArrowLeft') handleSwipe('left')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canSwipe, handleSwipe])

  return (
    <div className={`relative w-full h-full ${className}`}>
      <div className="absolute inset-0 flex items-end justify-center pb-32">
        {/* Stack container */}
        <div ref={containerRef} className="relative w-[min(95vw,580px)] h-[min(70vh,680px)]">
          {stack
            .filter((_, i) => i === 0)
            .map((item) => {
              return (
                <motion.div
                  key={item.id}
                  className="absolute inset-0 cursor-grab active:cursor-grabbing"
                  style={{ 
                    x: xSpring, 
                    rotate, 
                    zIndex: 10,
                    touchAction: 'none',
                  }}
                  drag="x"
                  dragConstraints={{ left: -500, right: 500 }}
                  dragElastic={0.2}
                  dragMomentum={false}
                  onDragEnd={onDragEnd}
                  whileDrag={{ 
                    scale: 1.02,
                    cursor: 'grabbing',
                  }}
                  whileTap={{ scale: 0.98 }}
                  initial={{ scale: 0.98, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                >
                  <Card item={item} />

                  {/* Badges */}
                  <div className="pointer-events-none absolute top-4 left-4 right-4 flex justify-between z-10">
                    <motion.div
                      className="text-emerald-500 font-bold text-xl tracking-widest bg-white/80 rounded px-3 py-1 border-stroke border-stroke"
                      style={{ opacity: opacityLike }}
                    >
                      LIKE
                    </motion.div>
                    <motion.div
                      className="text-rose-500 font-bold text-xl tracking-widest bg-white/80 rounded px-3 py-1 border-stroke border-stroke"
                      style={{ opacity: opacityNope }}
                    >
                      NOPE
                    </motion.div>
                  </div>
                </motion.div>
              )
            })}
        </div>
      </div>

      {/* Controls (optional) */}
      {canSwipe && (
        <div className="absolute bottom-6 left-0 right-0 flex items-center justify-center gap-6 z-20">
          <button
            type="button"
            onClick={() => handleSwipe('left')}
            className="px-4 py-2 rounded-full bg-white border-stroke border-stroke text-rose-600 shadow-sm hover:bg-rose-50 active:scale-95 transition-transform"
          >
            Nope
          </button>
          <button
            type="button"
            onClick={() => handleSwipe('right')}
            className="px-4 py-2 rounded-full bg-white border-stroke border-stroke text-emerald-600 shadow-sm hover:bg-emerald-50 active:scale-95 transition-transform"
          >
            Like
          </button>
        </div>
      )}

      {!canSwipe && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="px-4 py-2 rounded border-stroke border-stroke bg-white text-slate-700">No more cards</div>
        </div>
      )}
    </div>
  )
})

SwipeTinder.displayName = 'SwipeTinder'

export default SwipeTinder
