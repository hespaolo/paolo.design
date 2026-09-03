import type { ElementType, ReactNode } from 'react'

/**
 * Uppercase overline label (design-system atom, Tailwind-driven).
 * Geometry/typography live here; color and contextual layout stay on the
 * caller's className so variant-driven palettes (e.g. --card-eyebrow-fg)
 * keep working.
 */
export type EyebrowVariant = 'default' | 'card' | 'meta' | 'tag' | 'quiet'

const VARIANT_CLASSES: Record<EyebrowVariant, string> = {
  /** canonical 13px eyebrow */
  default: 'text-dt-eyebrow font-bold tracking-dt-eyebrow',
  /** compact 11px card overline (triptych) */
  card: 'text-dt-2xs font-extrabold tracking-dt-eyebrow',
  /** 12px metadata key (project page) */
  meta: 'text-dt-xs font-bold tracking-dt-meta',
  /** 12px soft tag (bento year) */
  tag: 'text-dt-xs font-semibold tracking-[0.08em]',
  /** 12px regular at meta tracking: the quiet key of a facts list, a card year, a tray title */
  quiet: 'text-dt-xs font-normal tracking-dt-meta',
}

export interface EyebrowProps {
  as?: ElementType<{ className?: string; children?: ReactNode }>
  variant?: EyebrowVariant
  className?: string
  children: ReactNode
}

const Eyebrow = ({ as: Tag = 'p', variant = 'default', className, children }: EyebrowProps) => (
  <Tag className={`m-0 uppercase ${VARIANT_CLASSES[variant]}${className ? ` ${className}` : ''}`}>
    {children}
  </Tag>
)

export default Eyebrow
