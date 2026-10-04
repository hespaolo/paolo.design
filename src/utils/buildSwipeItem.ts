import type { SwipeItem } from '../components/match/types'

export type ProjectContext = 'client' | 'internship' | 'academic' | 'personal' | 'hackathon'

export interface MatchItemData {
  id: number
  year: number
  showInMatch: boolean
  showInHome: boolean
  homeSection: 'websites' | 'other' | null
  category: string | null
  company: string
  companyLink: string
  context: ProjectContext
  client: string | null
  teamSize: number
  imageUrls: string[]
  /** CSS object-position for the cover on the home cards; absent means "center top". */
  coverPosition?: string
  /** Portrait 3:4 image that stands in for the cover on cards. */
  thumb?: string
}

/**
 * The images a card shows, in order: the portrait thumb in place of the 16:10
 * cover when the project has one, then the rest. Cards are taller than wide,
 * and a cover cut down to its middle loses the text at both sides.
 */
export function cardImageUrls(item: { imageUrls?: string[]; imageUrl?: string; thumb?: string }) {
  const images = item.imageUrls ?? (item.imageUrl ? [item.imageUrl] : [])
  return item.thumb ? [item.thumb, ...images.slice(1)] : images
}

type Translate = (key: string) => string

/**
 * Helper to collect array items from translations (technologies, achievements, hobbies).
 */
function getArrayFromTranslations(baseKey: string, t: Translate, maxItems: number = 10): string[] {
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
  maxItems: number = 12,
): { title: string; content: string; link?: string; linkLabel?: string }[] {
  const steps: { title: string; content: string; link?: string; linkLabel?: string }[] = []
  for (let i = 0; i < maxItems; i++) {
    const titleKey = `${baseKey}.${i}.title`
    const title = t(titleKey)
    if (title === titleKey) break
    const linkKey = `${baseKey}.${i}.link`
    const link = t(linkKey)
    const linkLabelKey = `${baseKey}.${i}.linkLabel`
    const linkLabel = t(linkLabelKey)
    steps.push({
      title,
      content: t(`${baseKey}.${i}.content`),
      link: link !== linkKey ? link : undefined,
      linkLabel: linkLabel !== linkLabelKey ? linkLabel : undefined,
    })
  }
  return steps
}

/**
 * Build a SwipeItem from match item data for use in ExpandedProjectView.
 */
export function buildSwipeItem(itemData: MatchItemData, t: Translate): SwipeItem {
  const itemId = itemData.id.toString()
  const technologies = getArrayFromTranslations(
    `match.items.${itemId}.projectDetails.technologies`,
    t,
  )
  const achievements = getArrayFromTranslations(
    `match.items.${itemId}.projectDetails.achievements`,
    t,
  )
  const hobbies = getArrayFromTranslations(`match.items.${itemId}.projectDetails.hobbies`, t)
  const steps = getStepsFromTranslations(`match.items.${itemId}.projectDetails.steps`, t)

  const durationKey = `match.items.${itemId}.projectDetails.duration`
  const duration = t(durationKey)
  const descriptionKey = `match.items.${itemId}.projectDetails.description`
  const description = t(descriptionKey)
  const roleKey = `match.items.${itemId}.projectDetails.role`
  const role = t(roleKey)

  return {
    id: itemData.id,
    title: t(`match.items.${itemId}.title`),
    subtitle: t(`match.items.${itemId}.subtitle`),
    year: itemData.year,
    company: itemData.company,
    companyLink: itemData.companyLink,
    context: itemData.context,
    client: itemData.client,
    teamSize: itemData.teamSize,
    imageUrls: itemData.imageUrls,
    thumb: itemData.thumb,
    projectDetails: {
      description: description !== descriptionKey ? description : undefined,
      role: role !== roleKey ? role : undefined,
      duration: duration !== durationKey ? duration : undefined,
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
  standalone = false,
): SwipeItem[] {
  return itemDataList
    .filter(itemData => itemData.showInMatch || (standalone && itemData.id === 1))
    .map(itemData => buildSwipeItem(itemData, t))
}
