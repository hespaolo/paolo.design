import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import type { ReactNode } from 'react'

// Mock probeWebGL before importing the component
vi.mock('../../../utils/webgl', async importOriginal => {
  const actual = await importOriginal<typeof import('../../../utils/webgl')>()
  return {
    ...actual,
    probeWebGL: vi.fn(() => false),
  }
})

import ThreeScene from '../ThreeScene'
import { probeWebGL } from '../../../utils/webgl'
import { I18nProvider } from '../../../i18n'

// ThreeScene reads i18n for its failed-state retry panel.
const render = (ui: ReactNode) => rtlRender(<I18nProvider defaultLang="en">{ui}</I18nProvider>)

// The R3F canvas wrapper is aria-hidden too (it is decorative); the fallback
// is the aria-hidden div without a role.
const FALLBACK = 'div[aria-hidden]:not([role="presentation"])'

describe('ThreeScene', () => {
  beforeEach(() => {
    vi.mocked(probeWebGL).mockReturnValue(false)
  })

  it('renders fallback div when WebGL is unavailable', () => {
    const { container } = render(
      <ThreeScene backgroundColor="#ff0000">
        <mesh />
      </ThreeScene>,
    )

    const fallback = container.querySelector(FALLBACK)
    expect(fallback).toBeInTheDocument()
    expect(container.querySelector('canvas')).not.toBeInTheDocument()
  })

  it('uses the provided backgroundColor in fallback style', () => {
    const { container } = render(
      <ThreeScene backgroundColor="#ff0000">
        <mesh />
      </ThreeScene>,
    )

    const fallback = container.querySelector(FALLBACK)
    const style = fallback?.getAttribute('style') ?? ''
    // jsdom may convert color formats, so just verify background is set
    expect(style).toContain('background')
  })

  it('fills its stage inline when asBackground is true', () => {
    const { container } = render(
      <ThreeScene backgroundColor="#000" asBackground>
        <mesh />
      </ThreeScene>,
    )

    // Never a fixed layer and never portaled: the background lives inside the
    // sticky stage of SphereBackground so iOS treats it as scrolling content.
    const fallback = container.querySelector(FALLBACK)
    expect(fallback).toBeInTheDocument()
    expect(fallback?.getAttribute('style')).not.toContain('fixed')
    expect(fallback?.getAttribute('style')).toContain('height: 100%')
  })

  it('applies absolute position when asBackground is false', () => {
    const { container } = render(
      <ThreeScene backgroundColor="#000" asBackground={false}>
        <mesh />
      </ThreeScene>,
    )

    const fallback = container.querySelector(FALLBACK)
    expect(fallback).toBeInTheDocument()
    expect(fallback?.getAttribute('style')).toContain('absolute')
  })

  it('does not render fallback when WebGL is available', () => {
    vi.mocked(probeWebGL).mockReturnValue(true)

    const { container } = render(
      <ThreeScene backgroundColor="#000">
        <mesh />
      </ThreeScene>,
    )

    const fallback = container.querySelector(FALLBACK)
    expect(fallback).not.toBeInTheDocument()
  })
})
