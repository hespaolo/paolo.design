import { describe, expect, it } from 'vitest'
import { fitsFrame, imageRatio } from '../imageRatio'

describe('imageRatio', () => {
  it('reads the generated size of a project image', () => {
    expect(imageRatio('/matchprojects/21senzafrizioni/00-cover.webp')).toBeCloseTo(1.6)
  })

  it('is undefined for an unknown image', () => {
    expect(imageRatio('/nope.webp')).toBeUndefined()
  })
})

describe('fitsFrame', () => {
  const cover = '/matchprojects/21senzafrizioni/00-cover.webp' // 16:10

  it('fills a frame of similar shape', () => {
    expect(fitsFrame(cover, 16 / 10)).toBe(true)
    expect(fitsFrame(cover, 4 / 3)).toBe(true)
  })

  it('refuses to cut a landscape screenshot down to a phone-shaped card', () => {
    expect(fitsFrame(cover, 0.56)).toBe(false)
    expect(fitsFrame(cover, 0.8)).toBe(false)
  })

  it('counts unknown sizes and unmeasured frames as a fit', () => {
    expect(fitsFrame('/nope.webp', 0.5)).toBe(true)
    expect(fitsFrame(cover, undefined)).toBe(true)
  })
})
