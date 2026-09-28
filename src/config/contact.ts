/**
 * Centralized contact configuration
 */

export const CONTACT = {
  email: 'paolo.frassato@gmail.com',
  subject: 'Inquiry about project',
  instagram: 'https://www.instagram.com/http.paolo.design/',
  linkedin: 'https://www.linkedin.com/in/paolo-frassato/',
  /** Italian VAT number (partita IVA), without the IT prefix the EU format adds.
   *  Required by law on the home page of a VAT-registered site (DPR 633/72, art. 35);
   *  shown in the footer of every page that has one. */
  vatNumber: '13496670012',
} as const

/**
 * The /:lang/contact form is switched off: enquiries come by email, LinkedIn or
 * Instagram only. The page (src/pages/Contact.tsx) and /api/contact stay in the
 * repo for the Google Ads campaigns. To bring it back: set this to true, add
 * 'contact' back to STATIC_ROUTES in scripts/prerender.mjs, and make sure
 * production runs server/index.js (a static host answers the POST with an empty
 * 200 and every message is lost).
 */
export const CONTACT_FORM_ENABLED = false

/**
 * Get the full mailto URL. Callers can override the subject and add a prefilled
 * body — the services page uses this so each package sends an already-qualified
 * enquiry instead of a bare "how much does it cost?".
 *
 * Newlines in `body` must be real 
: URLSearchParams encodes them to %0A on its
 * own, so pre-encoding them here would double-encode to %250A.
 */
export const getMailtoUrl = (subject: string = CONTACT.subject, body?: string) => {
  // NOT URLSearchParams: it encodes spaces as "+", which is right for a form
  // body but wrong for mailto: parameters — mail clients render the plus signs
  // literally ("Richiesta+—+Sito+semplice"). Percent-encoding is what mailto
  // expects, and encodeURIComponent also turns newlines into %0A.
  const params = [`subject=${encodeURIComponent(subject)}`]
  if (body) params.push(`body=${encodeURIComponent(body)}`)
  return `mailto:${CONTACT.email}?${params.join('&')}`
}
