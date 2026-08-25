import { forwardRef, memo, useCallback, useImperativeHandle, useRef } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from 'framer-motion'
import SwipeCard from './SwipeCard'
import type { ExpandOrigin, SwipeItem } from './types'
import { project, spring } from '../../utils/springs'

export interface SwipeDeckHandle {
  /** Throw the card off screen as if it had been flicked, then commit. */
  swipe: (direction: 'left' | 'right') => void
}

interface SwipeDraggableCardProps {
  item: SwipeItem
  onSwipeLeft: () => void
  onSwipeRight: () => void
  onExpand: (origin: ExpandOrigin) => void
  effectiveThreshold: number
}

// A throw leaves the screen: critically damped, it just keeps going the way the
// hand sent it. The undecided release settles back with the finger's velocity
// and a little bounce, because that motion did carry momentum.
const THROW = (velocity: number) => spring(0.45, 1, { velocity })
const SETTLE = (velocity: number) => spring(0.4, 0.8, { velocity })
// A button press has no momentum: same throw, nominal velocity, no bounce.
const BUTTON_VELOCITY = 1400
// How far the card may wander vertically before it starts to resist.
const Y_SLACK = 120

const SwipeDraggableCard = memo(
  forwardRef<SwipeDeckHandle, SwipeDraggableCardProps>(
    ({ item, onSwipeLeft, onSwipeRight, onExpand, effectiveThreshold }, ref) => {
      const reduceMotion = useReducedMotion()
      const cardRef = useRef<HTMLDivElement>(null)
      const committed = useRef(false)

      const x = useMotionValue(0)
      const y = useMotionValue(0)
      const opacity = useMotionValue(1)
      // Rotation and the LIKE/NOPE stamps are derived from x, never set on their
      // own: whatever x does, dragged or thrown or grabbed mid-flight, they follow.
      const rotate = useTransform(x, [-160, 160], [-20, 20], { clamp: true })
      const opacityLike = useTransform(x, [0, 80, 140], [0, 0.6, 1])
      const opacityNope = useTransform(x, [-140, -80, 0], [1, 0.6, 0])
      const scaleLike = useTransform(x, [0, 60, 120], [0.3, 0.7, 1.15])
      const scaleNope = useTransform(x, [-120, -60, 0], [1.15, 0.7, 0.3])
      const rotateLabelLike = useTransform(x, [0, 100], [0, -10])
      const rotateLabelNope = useTransform(x, [-100, 0], [10, 0])

      const commit = useCallback(
        (direction: 'left' | 'right') => {
          if (committed.current) return
          committed.current = true
          if (direction === 'right') onSwipeRight()
          else onSwipeLeft()
        },
        [onSwipeLeft, onSwipeRight],
      )

      const fly = useCallback(
        (direction: 'left' | 'right', velocity: { x: number; y: number }) => {
          if (reduceMotion) {
            // No slide under reduced motion: the card fades where it is.
            animate(opacity, 0, { duration: 0.18, onComplete: () => commit(direction) })
            return
          }
          const width = cardRef.current?.offsetWidth ?? 400
          const viewport = typeof window !== 'undefined' ? window.innerWidth : 1200
          // The card is gone once its centre has cleared half the viewport plus
          // its own width; the target sits a little past that so the spring is
          // still moving when it crosses the line.
          const offscreen = viewport / 2 + width
          const sign = direction === 'right' ? 1 : -1
          const target = sign * (offscreen + 80)

          // Commit the moment the card is out of sight, not when the spring
          // settles: the next card should be there as early as possible.
          animate(x, target, {
            ...THROW(velocity.x),
            restDelta: 2,
            restSpeed: 20,
            onUpdate: (value: number) => {
              if (Math.abs(value) >= offscreen) commit(direction)
            },
            onComplete: () => commit(direction),
          })
          // The vertical drift keeps the hand's direction too: a throw aimed
          // upward leaves upward.
          const drift = Math.max(-200, Math.min(200, project(velocity.y)))
          animate(y, y.get() + drift, THROW(velocity.y))
        },
        [commit, opacity, reduceMotion, x, y],
      )

      const settle = useCallback(
        (velocity: { x: number; y: number }) => {
          animate(x, 0, SETTLE(velocity.x))
          animate(y, 0, SETTLE(velocity.y))
        },
        [x, y],
      )

      const onDragEnd = useCallback(
        (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
          // Decide from where the flick would land, not from where the finger
          // let go: a short fast flick commits, a long slow drag pulled back
          // toward the centre does not. x.get() is the live on-screen value,
          // which also covers a card grabbed mid-throw.
          const projected = x.get() + project(info.velocity.x)
          if (projected > effectiveThreshold) fly('right', info.velocity)
          else if (projected < -effectiveThreshold) fly('left', info.velocity)
          else settle(info.velocity)
        },
        [effectiveThreshold, fly, settle, x],
      )

      useImperativeHandle(
        ref,
        () => ({
          swipe: direction => {
            if (committed.current) return
            fly(direction, { x: direction === 'right' ? BUTTON_VELOCITY : -BUTTON_VELOCITY, y: 0 })
          },
        }),
        [fly],
      )

      return (
        <motion.div
          ref={cardRef}
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
          style={{ x, y, rotate, opacity, zIndex: 10, touchAction: 'none' }}
          // Free along x; along y the card follows the finger and then starts
          // to resist, so it can be thrown at an angle but not carried away.
          drag
          dragConstraints={{ top: -Y_SLACK, bottom: Y_SLACK }}
          dragElastic={{ top: 0.35, bottom: 0.35 }}
          // Release physics live in onDragEnd, where the velocity is projected;
          // framer's own inertia would fight them.
          dragMomentum={false}
          onDragEnd={onDragEnd}
          // Pointer-down feedback: the card lifts under the finger the moment
          // it is touched, before it has moved.
          whileTap={{ scale: 1.02 }}
          whileDrag={{ scale: 1.02 }}
          initial={{ scale: 0.98, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={spring(0.35)}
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
  ),
)

SwipeDraggableCard.displayName = 'SwipeDraggableCard'

export default SwipeDraggableCard
