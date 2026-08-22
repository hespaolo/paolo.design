import { memo, useCallback, useEffect, useRef, useState } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type PanInfo,
} from 'framer-motion'
import SwipeCard from './SwipeCard'
import type { SwipeItem } from './types'

interface SwipeDraggableCardProps {
  item: SwipeItem
  onSwipeLeft: () => void
  onSwipeRight: () => void
  onExpand: () => void
  effectiveThreshold: number
}

const springConfig = {
  stiffness: 300,
  damping: 28,
  mass: 0.6,
}

const SwipeDraggableCard = memo(
  ({ item, onSwipeLeft, onSwipeRight, onExpand, effectiveThreshold }: SwipeDraggableCardProps) => {
    const x = useMotionValue(0)
    const y = useMotionValue(0)
    const rotate = useMotionValue(0)
    const [isDragging, setIsDragging] = useState(false)
    const inFlight = useRef(false)

    const xSpring = useSpring(x, springConfig)
    const ySpring = useSpring(y, springConfig)
    const rotateSpring = useSpring(rotate, springConfig)
    const opacityLike = useTransform(x, [0, 80, 140], [0, 0.6, 1])
    const opacityNope = useTransform(x, [-140, -80, 0], [1, 0.6, 0])
    const scaleLike = useTransform(x, [0, 60, 120], [0.3, 0.7, 1.15])
    const scaleNope = useTransform(x, [-120, -60, 0], [1.15, 0.7, 0.3])
    const rotateLabelLike = useTransform(x, [0, 100], [0, -10])
    const rotateLabelNope = useTransform(x, [-100, 0], [10, 0])

    const onDragStart = useCallback(() => {
      setIsDragging(true)
    }, [])

    const onDrag = useCallback(
      (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        const offsetX = info.offset.x
        const offsetY = info.offset.y

        x.set(offsetX)
        y.set(offsetY)

        const maxRotation = 20
        const rotationValue = Math.max(-maxRotation, Math.min(maxRotation, offsetX * 0.15))
        rotate.set(rotationValue)
      },
      [rotate, x, y],
    )

    const handleSwipe = useCallback(
      (direction: 'left' | 'right') => {
        if (inFlight.current) return
        inFlight.current = true

        animate(x, direction === 'right' ? 1000 : -1000, {
          type: 'spring',
          stiffness: 200,
          damping: 25,
          restDelta: 1,
          restSpeed: 1,
        })

        animate(y, y.get(), {
          type: 'spring',
          stiffness: 200,
          damping: 25,
          restDelta: 1,
          restSpeed: 1,
        })

        window.setTimeout(() => {
          if (direction === 'right') {
            onSwipeRight()
          } else {
            onSwipeLeft()
          }
          inFlight.current = false
        }, 400)
      },
      [onSwipeLeft, onSwipeRight, x, y],
    )

    const onDragEnd = useCallback(
      (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        if (inFlight.current) return

        setIsDragging(false)

        const isDecisiveRight =
          info.offset.x > effectiveThreshold || (info.velocity.x > 500 && info.offset.x > 50)
        const isDecisiveLeft =
          info.offset.x < -effectiveThreshold || (info.velocity.x < -500 && info.offset.x < -50)

        if (isDecisiveRight) {
          handleSwipe('right')
          return
        }

        if (isDecisiveLeft) {
          handleSwipe('left')
          return
        }

        const snapBackConfig = {
          type: 'spring' as const,
          stiffness: 350,
          damping: 28,
          mass: 0.6,
          restDelta: 0.5,
          restSpeed: 0.5,
        }

        animate(rotate, 0, snapBackConfig)
        animate(x, 0, snapBackConfig)
        animate(y, 0, snapBackConfig)
      },
      [effectiveThreshold, handleSwipe, rotate, x, y],
    )

    useEffect(() => {
      x.set(0)
      y.set(0)
      rotate.set(0)
    }, [item.id, rotate, x, y])

    return (
      <motion.div
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        style={{
          x: isDragging ? x : xSpring,
          y: isDragging ? y : ySpring,
          rotate: isDragging ? rotate : rotateSpring,
          zIndex: 10,
          touchAction: 'none',
        }}
        drag
        dragConstraints={{ left: -600, right: 600, top: -600, bottom: 600 }}
        dragElastic={0.9}
        dragMomentum={false}
        dragTransition={{
          bounceStiffness: 300,
          bounceDamping: 25,
          power: 0.2,
          timeConstant: 150,
        }}
        onDragStart={onDragStart}
        onDrag={onDrag}
        onDragEnd={onDragEnd}
        whileDrag={{
          scale: 1.02,
          cursor: 'grabbing',
          transition: { type: 'spring', stiffness: 400, damping: 30 },
        }}
        whileTap={{ scale: 0.98 }}
        initial={{ scale: 0.98, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{
          opacity: 0,
          scale: 0.8,
          transition: { duration: 0.2, ease: 'easeInOut' },
        }}
        transition={{
          type: 'spring',
          damping: 28,
          stiffness: 350,
          mass: 0.6,
        }}
      >
        <SwipeCard item={item} onExpand={onExpand} />

        <motion.div
          className="swipe-card-label swipe-card-label--like"
          style={{
            opacity: opacityLike,
            scale: scaleLike,
            rotate: rotateLabelLike,
          }}
          aria-hidden
        >
          LIKE
        </motion.div>
        <motion.div
          className="swipe-card-label swipe-card-label--nope"
          style={{
            opacity: opacityNope,
            scale: scaleNope,
            rotate: rotateLabelNope,
          }}
          aria-hidden
        >
          NOPE
        </motion.div>
      </motion.div>
    )
  },
)

SwipeDraggableCard.displayName = 'SwipeDraggableCard'

export default SwipeDraggableCard
