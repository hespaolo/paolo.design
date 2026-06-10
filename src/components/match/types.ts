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
  projectDetails?: {
    description?: string
    technologies?: string[]
    achievements?: string[]
    hobbies?: string[]
    role?: string
    steps?: { title: string; content: string }[]
  }
}
