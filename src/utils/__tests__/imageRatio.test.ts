import { describe, expect, it } from 'vitest'
import { imageRatio } from '../imageRatio'

describe('imageRatio', () => {
  it('reads the generated size of a project image', () => {
    expect(imageRatio('/matchprojects/21senzafrizioni/00-cover.webp')).toBeCloseTo(1.6)
  })

  it('is undefined for an unknown image', () => {
    expect(imageRatio('/nope.webp')).toBeUndefined()
  })
})
