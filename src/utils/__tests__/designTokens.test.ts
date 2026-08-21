import { describe, it, expect } from 'vitest'
import tokens, { getToken } from '../designTokens'

describe('design tokens structure', () => {
  it('has a color section with base and semantic', () => {
    expect(tokens.color).toBeDefined()
    expect(tokens.color.base).toBeDefined()
    expect(tokens.color.semantic).toBeDefined()
  })

  it('has typography section with fontFamily, fontSize, fontWeight', () => {
    expect(tokens.typography).toBeDefined()
    expect(tokens.typography.fontFamily).toBeDefined()
    expect(tokens.typography.fontSize).toBeDefined()
    expect(tokens.typography.fontWeight).toBeDefined()
  })

  it('has spacing section with scale and component', () => {
    expect(tokens.spacing).toBeDefined()
    expect(tokens.spacing.scale).toBeDefined()
    expect(tokens.spacing.component).toBeDefined()
  })

  it('has layout section with zIndex and breakpoint', () => {
    expect(tokens.layout).toBeDefined()
    expect(tokens.layout.zIndex).toBeDefined()
    expect(tokens.layout.breakpoint).toBeDefined()
  })

  it('has border, shadow, effect, transition, animation sections', () => {
    expect(tokens.border).toBeDefined()
    expect(tokens.shadow).toBeDefined()
    expect(tokens.effect).toBeDefined()
    expect(tokens.transition).toBeDefined()
    expect(tokens.animation).toBeDefined()
  })

  // Compared case-insensitively on purpose: index.css is the source of truth and
  // it goes through prettier, which lowercases hex literals. Asserting the exact
  // casing made the test fail the first time the tokens were regenerated after a
  // format run, for a colour that had not changed.
  it('has base colors black and white', () => {
    expect(tokens.color.base.black.toLowerCase()).toBe('#000000')
    expect(tokens.color.base.white.toLowerCase()).toBe('#ffffff')
  })
})

describe('getToken', () => {
  it('retrieves a nested token by dot path', () => {
    expect(getToken('color.base.black')).toBe('#000000')
  })

  it('retrieves deep token paths', () => {
    expect(getToken('typography.fontWeight.bold')).toBe(700)
  })

  it('returns undefined for invalid paths', () => {
    expect(getToken('nonexistent.path')).toBeUndefined()
    expect(getToken('color.nonexistent')).toBeUndefined()
  })
})
