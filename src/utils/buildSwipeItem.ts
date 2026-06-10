import type { SwipeItem } from '../components/match/types'

export interface MatchItemData {
  id: number
  year: number
  showInMatch: boolean
  showInHome: boolean
  homeSection: 'websites' | 'other' | null
  category: string | null
  company: string
  companyLink: string
  imageUrls: string[]
}

type Translate = (key: string) => string

/**
 * Helper to collect array items from translations (technologies, achievements, hobbies).
 */
function getArrayFromTranslations(
  baseKey: string,
  t: Translate,
  maxItems: number = 10
): string[] {
  const items: string[] = []
  for (let i = 0; i < maxItems; i++) {
    const key = `${baseKey}.${i}`
    const value = t(key)
    if (value === key) break
    items.push(value)
  }
  return items
}

/**
 * Helper to collect step objects ({ title, content }) from translations.
 * Stops as soon as a step's `.title` key is missing.
 */
function getStepsFromTranslations(
  baseKey: string,
  t: Translate,
  maxItems: number = 12
): { title: string; content: string }[] {
  const steps: { title: string; content: string }[] = []
  for (let i = 0; i < maxItems; i++) {
    const titleKey = `${baseKey}.${i}.title`
    const title = t(titleKey)
    if (title === titleKey) break
    steps.push({ title, content: t(`${baseKey}.${i}.content`) })
  }
  return steps
}

/**
 * Build a SwipeItem from match item data for use in ExpandedProjectView.
 */
export function buildSwipeItem(
  itemData: MatchItemData,
  t: Translate
): SwipeItem {
  const itemId = itemData.id.toString()
  const technologies = getArrayFromTranslations(
    `match.items.${itemId}.projectDetails.technologies`,
    t
  )
  const achievements = getArrayFromTranslations(
    `match.items.${itemId}.projectDetails.achievements`,
    t
  )
  const hobbies = getArrayFromTranslations(
    `match.items.${itemId}.projectDetails.hobbies`,
    t
  )
  const steps = getStepsFromTranslations(
    `match.items.${itemId}.projectDetails.steps`,
    t
  )

  return {
    id: itemData.id,
    title: t(`match.items.${itemId}.title`),
    subtitle: t(`match.items.${itemId}.subtitle`),
    year: itemData.year,
    company: itemData.company,
    companyLink: itemData.companyLink,
    imageUrls: itemData.imageUrls,
    projectDetails: {
      description: t(`match.items.${itemId}.projectDetails.description`),
      role: t(`match.items.${itemId}.projectDetails.role`),
      technologies: technologies.length > 0 ? technologies : undefined,
      achievements: achievements.length > 0 ? achievements : undefined,
      hobbies: hobbies.length > 0 ? hobbies : undefined,
      steps: steps.length > 0 ? steps : undefined,
    },
  }
}

export function buildMatchItems(
  itemDataList: MatchItemData[],
  t: Translate,
  standalone = false
): SwipeItem[] {
  return itemDataList
    .filter((itemData) => itemData.showInMatch || (standalone && itemData.id === 1))
    .map((itemData) => buildSwipeItem(itemData, t))
}
