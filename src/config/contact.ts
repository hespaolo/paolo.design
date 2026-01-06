/**
 * Centralized contact configuration
 */

export const CONTACT = {
  email: 'paolo.frassato@gmail.com',
  subject: 'Inquiry about project',
  instagram: 'https://www.instagram.com/http.paolo.design/',
  linkedin: 'https://www.linkedin.com/in/paolo-frassato-6b540b152/',
} as const

/**
 * Get the full mailto URL with email and subject
 */
export const getMailtoUrl = () => {
  return `mailto:${CONTACT.email}?subject=${encodeURIComponent(CONTACT.subject)}`
}











