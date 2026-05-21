export type PageType = 'home-page' | 'match-page' | 'world-page'

export type Lang = 'en' | 'dk' | 'it'

export const SUPPORTED_LANGS: Lang[] = ['en', 'dk', 'it']

const LANG_SET = new Set<string>(SUPPORTED_LANGS)

const CHROME_HIDDEN_PATHS = new Set(['/design-system', '/allarme-regio'])

/** Remove the leading /:lang segment from a pathname, e.g. "/en/home" -> "/home" */
export function stripLangPrefix(pathname: string): string {
  const match = pathname.match(/^\/(en|it|dk)(\/.*)?$/)
  return match ? (match[2] || '/') : pathname
}

export function isValidLang(value: string): value is Lang {
  return LANG_SET.has(value)
}

export function isStandaloneMatch(search: string): boolean {
  return new URLSearchParams(search).get('standalone') === 'true'
}

export function getPageType(pathname: string, search: string): PageType {
  const path = stripLangPrefix(pathname)

  if (isStandaloneMatch(search) || path === '/match') {
    return 'match-page'
  }

  if (path === '/home' || path === '/contemporary' || path === '/privacy' || path === '/cookie-policy') {
    return 'home-page'
  }

  return 'world-page'
}

export function shouldHideChrome(pathname: string, search: string): boolean {
  const path = stripLangPrefix(pathname)
  return !isStandaloneMatch(search) && CHROME_HIDDEN_PATHS.has(path)
}
