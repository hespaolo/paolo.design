import { useMemo, type ReactNode, type PointerEvent } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'

interface MagneticProps {
  children: ReactNode
  className?: string
  /** Max pull toward the cursor, px. */
  range?: number
}

/**
 * Wrapper that leans up to ±range px toward a fine pointer and springs back
 * on leave. Inert on touch devices and under prefers-reduced-motion.
 */
const Magnetic = ({ children, className, range = 6 }: MagneticProps) => {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 220, damping: 18 })
  const sy = useSpring(y, { stiffness: 220, damping: 18 })
  const finePointer = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches,
    [],
  )

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!finePointer || reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    const relX = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
    const relY = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
    x.set(Math.max(-1, Math.min(1, relX)) * range)
    y.set(Math.max(-1, Math.min(1, relY)) * range)
  }
  const onLeave = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div
      className={className}
      style={{ x: sx, y: sy }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </motion.div>
  )
}

export default Magnetic
