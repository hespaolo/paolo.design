import { memo, useCallback, useMemo, useRef, useState, useEffect } from 'react'
import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'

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

const clamp = (num: number, min: number, max: number) => Math.min(Math.max(num, min), max)

const Card = memo(({ item }: { item: SwipeItem }) => {
  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden border-stroke border-stroke shadow-[0_8px_30px_rgba(0,0,0,0.12)] bg-white">
      <img
        src={item.imageUrl}
        alt={item.title}
        className="absolute inset-0 w-full h-full object-cover"
        draggable={false}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/0 to-black/0" />
      <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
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
    x.stop()
    x.set(to)

    setTimeout(() => {
      if (dir === 'right') onSwipeRight?.(item)
      else onSwipeLeft?.(item)
      setIndex(prev => prev + 1)
      inFlight.current = false
    }, 150)
  }, [canSwipe, index, items, onSwipeLeft, onSwipeRight, x])

  const onDragEnd = useCallback((_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offsetX = info.offset.x
    const velocityX = info.velocity.x
    // Velocity-based and distance-based decision
    if (velocityX > 600 || offsetX > effectiveThreshold) return handleSwipe('right')
    if (velocityX < -600 || offsetX < -effectiveThreshold) return handleSwipe('left')
    // snap back
    x.stop()
    x.set(0)
  }, [handleSwipe, effectiveThreshold, x])

  // Basic keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!canSwipe) return
      if (e.key === 'ArrowRight') handleSwipe('right')
      if (e.key === 'ArrowLeft') handleSwipe('left')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canSwipe, handleSwipe])

  return (
    <div className={`relative w-full h-full ${className}`}>
      <div className="absolute inset-0 flex items-center justify-center">
        {/* Stack container */}
        <div ref={containerRef} className="relative w-[min(92vw,420px)] h-[min(78vh,720px)]">
          {stack
            .map((item, i) => {
              const isTop = i === 0
              const depth = stack.length - i - 1
              const scale = clamp(1 - depth * 0.04, 0.86, 1)
              const translateY = depth * 8

              if (isTop) {
                return (
                  <motion.div
                    key={item.id}
                    className="absolute inset-0 touch-none cursor-grab"
                    style={{ x, rotate, touchAction: 'none' }}
                    drag="x"
                    dragElastic={0.18}
                    dragMomentum={false}
                    onDragEnd={onDragEnd}
                    whileTap={{ scale: 0.98, cursor: 'grabbing' }}
                    initial={{ scale: 0.98, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <Card item={item} />

                    {/* Badges */}
                    <div className="pointer-events-none absolute top-4 left-4 right-4 flex justify-between">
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
              }

              return (
                <motion.div
                  key={item.id}
                  className="absolute inset-0"
                  style={{
                    transform: `translateY(${translateY}px) scale(${scale})`,
                  }}
                  initial={{ opacity: 0, scale: scale * 0.98 }}
                  animate={{ opacity: 1, scale }}
                >
                  <Card item={item} />
                </motion.div>
              )
            })}
        </div>
      </div>

      {/* Controls (optional) */}
      {canSwipe && (
        <div className="absolute bottom-6 left-0 right-0 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => handleSwipe('left')}
            className="px-4 py-2 rounded-full bg-white border-stroke border-stroke text-rose-600 shadow-sm hover:bg-rose-50"
          >
            Nope
          </button>
          <button
            type="button"
            onClick={() => handleSwipe('right')}
            className="px-4 py-2 rounded-full bg-white border-stroke border-stroke text-emerald-600 shadow-sm hover:bg-emerald-50"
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
