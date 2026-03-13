export type PageType = 'home-page' | 'match-page' | 'world-page'

const CHROME_HIDDEN_PATHS = new Set(['/design-system', '/allarme-regio'])

export function isStandaloneMatch(search: string): boolean {
  return new URLSearchParams(search).get('standalone') === 'true'
}

export function getPageType(pathname: string, search: string): PageType {
  if (isStandaloneMatch(search) || pathname === '/match') {
    return 'match-page'
  }

  if (pathname === '/home' || pathname === '/contemporary') {
    return 'home-page'
  }

  return 'world-page'
}

export function shouldHideChrome(pathname: string, search: string): boolean {
  return !isStandaloneMatch(search) && CHROME_HIDDEN_PATHS.has(pathname)
}
