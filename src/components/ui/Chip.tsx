import type { ReactNode } from 'react'

/**
 * Pill tag (design-system atom, Tailwind-driven).
 * Geometry/typography live here; colors (background, border-color, text)
 * stay on the caller's className so contextual palettes keep working.
 */
export type ChipVariant = 'card' | 'tech' | 'tag'

const VARIANT_CLASSES: Record<ChipVariant, string> = {
  /** compact bordered pill (triptych cards) */
  card: 'rounded-dt-button border px-dt-3 py-[5px] text-dt-xs font-bold',
  /** roomy glass tech chip (project page) */
  tech: 'rounded-dt-button border px-dt-6 py-[9px] text-dt-xs font-semibold backdrop-blur-[8px]',
  /** soft square-ish tag (bento cards) */
  tag: 'rounded-dt-chip px-dt-2 py-[2px] text-dt-xs font-medium',
}

export interface ChipProps {
  variant?: ChipVariant
  className?: string
  children: ReactNode
}

const Chip = ({ variant = 'card', className, children }: ChipProps) => (
  <span
    className={`inline-flex items-center whitespace-nowrap ${VARIANT_CLASSES[variant]}${className ? ` ${className}` : ''}`}
  >
    {children}
  </span>
)

export default Chip
