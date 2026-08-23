import { describe, it, expect } from 'vitest'
import {
  stripLangPrefix,
  isValidLang,
  isStandaloneMatch,
  getPageType,
  shouldHideChrome,
  SUPPORTED_LANGS,
} from '../routeState'

describe('stripLangPrefix', () => {
  it('strips /en/home to /home', () => {
    expect(stripLangPrefix('/en/home')).toBe('/home')
  })

  it('strips /it/match to /match', () => {
    expect(stripLangPrefix('/it/match')).toBe('/match')
  })

  it('strips /dk/world to /world', () => {
    expect(stripLangPrefix('/dk/world')).toBe('/world')
  })

  it('returns / when path is just the lang prefix', () => {
    expect(stripLangPrefix('/en')).toBe('/')
  })

  it('returns / when path is lang prefix with trailing slash', () => {
    expect(stripLangPrefix('/en/')).toBe('/')
  })

  it('preserves paths without a valid lang prefix', () => {
    expect(stripLangPrefix('/home')).toBe('/home')
    expect(stripLangPrefix('/fr/home')).toBe('/fr/home')
    expect(stripLangPrefix('/')).toBe('/')
  })

  it('handles nested paths', () => {
    expect(stripLangPrefix('/en/design-system')).toBe('/design-system')
    expect(stripLangPrefix('/it/allarme-regio')).toBe('/allarme-regio')
  })
})

describe('isValidLang', () => {
  it('returns true for supported languages', () => {
    expect(isValidLang('en')).toBe(true)
    expect(isValidLang('it')).toBe(true)
    expect(isValidLang('dk')).toBe(true)
  })

  it('returns false for unsupported languages', () => {
    expect(isValidLang('fr')).toBe(false)
    expect(isValidLang('de')).toBe(false)
    expect(isValidLang('')).toBe(false)
    expect(isValidLang('EN')).toBe(false)
  })
})

describe('SUPPORTED_LANGS', () => {
  it('contains exactly en, dk, it', () => {
    expect(SUPPORTED_LANGS).toEqual(['en', 'dk', 'it'])
  })
})

describe('isStandaloneMatch', () => {
  it('returns true when standalone=true', () => {
    expect(isStandaloneMatch('?standalone=true')).toBe(true)
  })

  it('returns false when standalone is absent', () => {
    expect(isStandaloneMatch('')).toBe(false)
    expect(isStandaloneMatch('?foo=bar')).toBe(false)
  })

  it('returns false when standalone is not "true"', () => {
    expect(isStandaloneMatch('?standalone=false')).toBe(false)
    expect(isStandaloneMatch('?standalone=1')).toBe(false)
  })
})

describe('getPageType', () => {
  it('returns home-page for /home', () => {
    expect(getPageType('/home', '')).toBe('home-page')
    expect(getPageType('/en/home', '')).toBe('home-page')
  })

  it('returns home-page for /contemporary', () => {
    expect(getPageType('/contemporary', '')).toBe('home-page')
    expect(getPageType('/it/contemporary', '')).toBe('home-page')
  })

  it('returns match-page for /match', () => {
    expect(getPageType('/match', '')).toBe('match-page')
    expect(getPageType('/en/match', '')).toBe('match-page')
  })

  it('returns match-page when standalone=true regardless of path', () => {
    expect(getPageType('/en/home', '?standalone=true')).toBe('match-page')
    expect(getPageType('/en/art', '?standalone=true')).toBe('match-page')
  })

  // Only /art may be art-page: that type also sets pointer-events: none on the
  // bar so taps reach the 3D scene, which broke the navbar everywhere else.
  it('returns art-page only for /art (the room, renamed from /world)', () => {
    expect(getPageType('/en/art', '')).toBe('art-page')
    // /world is a redirect now, not a page type of its own.
    expect(getPageType('/en/world', '')).toBe('content-page')
    expect(getPageType('/en/design-system', '')).toBe('content-page')
    expect(getPageType('/en/allarme-regio', '')).toBe('content-page')
    expect(getPageType('/en/queer', '')).toBe('content-page')
    expect(getPageType('/en/services', '')).toBe('content-page')
    expect(getPageType('/en/project/3', '')).toBe('content-page')
  })

  // The two editorial pages wear the cream skin, so they take the same navbar as
  // the home page: a light-on-dark bar would vanish into them.
  it('returns home-page for every cream page', () => {
    for (const path of [
      '/home',
      '/contemporary',
      '/privacy',
      '/cookie-policy',
      '/about',
      '/manifesto',
    ]) {
      expect(getPageType(`/en${path}`, '')).toBe('home-page')
    }
  })
})

describe('shouldHideChrome', () => {
  it('returns true for /design-system', () => {
    expect(shouldHideChrome('/en/design-system', '')).toBe(true)
    expect(shouldHideChrome('/design-system', '')).toBe(true)
  })

  it('returns true for /allarme-regio', () => {
    expect(shouldHideChrome('/en/allarme-regio', '')).toBe(true)
  })

  it('returns false for normal pages', () => {
    expect(shouldHideChrome('/en/home', '')).toBe(false)
    expect(shouldHideChrome('/en/match', '')).toBe(false)
    expect(shouldHideChrome('/en/art', '')).toBe(false)
  })

  it('returns false when standalone=true even for hidden paths', () => {
    expect(shouldHideChrome('/en/design-system', '?standalone=true')).toBe(false)
  })
})
