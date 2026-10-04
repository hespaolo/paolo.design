import type { ProjectContext } from '../../utils/buildSwipeItem'

export interface SwipeItem {
  id: string | number
  title: string
  imageUrl?: string
  imageUrls?: string[]
  /** Portrait image for the first slide of the card, in place of the cover. */
  thumb?: string
  subtitle?: string
  description?: string
  year?: string | number
  company?: string
  companyLink?: string
  context?: ProjectContext
  client?: string | null
  teamSize?: number
  projectDetails?: {
    description?: string
    technologies?: string[]
    achievements?: string[]
    hobbies?: string[]
    role?: string
    duration?: string
    steps?: { title: string; content: string; link?: string; linkLabel?: string }[]
  }
}

/** Viewport point the "open project" control was pressed at, so the detail
 *  view can grow out of it instead of out of the centre of the screen. */
export interface ExpandOrigin {
  x: number
  y: number
}
