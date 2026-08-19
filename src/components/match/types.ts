import type { ProjectContext } from '../../utils/buildSwipeItem'

export interface SwipeItem {
  id: string | number
  title: string
  imageUrl?: string
  imageUrls?: string[]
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
