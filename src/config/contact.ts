/**
 * Centralized contact configuration
 */

export const CONTACT = {
  email: 'paolo.frassato@gmail.com',
  subject: 'Inquiry about project',
  instagram: 'https://www.instagram.com/http.paolo.design/',
} as const

/**
 * Get the full mailto URL with email and subject
 */
export const getMailtoUrl = () => {
  return `mailto:${CONTACT.email}?subject=${encodeURIComponent(CONTACT.subject)}`
}











