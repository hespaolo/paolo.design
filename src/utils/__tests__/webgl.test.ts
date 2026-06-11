import { describe, it, expect, vi, beforeEach } from 'vitest'
import { probeWebGL, getRendererOptions } from '../webgl'

describe('probeWebGL', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns false when getContext returns null for both webgl2 and webgl', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(probeWebGL()).toBe(false)
  })

  it('returns true when webgl2 context is available', () => {
    const mockCtx = {
      getExtension: vi.fn().mockReturnValue({ loseContext: vi.fn() }),
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((type: string) => {
      if (type === 'webgl2') return mockCtx as unknown as WebGL2RenderingContext
      return null
    })

    expect(probeWebGL()).toBe(true)
    expect(mockCtx.getExtension).toHaveBeenCalledWith('WEBGL_lose_context')
  })

  it('returns true when only webgl (v1) context is available', () => {
    const mockCtx = {
      getExtension: vi.fn().mockReturnValue(null),
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((type: string) => {
      if (type === 'webgl2') return null
      if (type === 'webgl') return mockCtx as unknown as WebGLRenderingContext
      return null
    })

    expect(probeWebGL()).toBe(true)
  })

  it('returns false when getContext throws', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      throw new Error('GPU unavailable')
    })

    expect(probeWebGL()).toBe(false)
  })
})

describe('getRendererOptions', () => {
  it('disables antialias on mobile', () => {
    const opts = getRendererOptions(true)
    expect(opts.antialias).toBe(false)
  })

  it('enables antialias on desktop', () => {
    const opts = getRendererOptions(false)
    expect(opts.antialias).toBe(true)
  })

  it('uses opaque canvas (alpha false)', () => {
    expect(getRendererOptions(true).alpha).toBe(false)
    expect(getRendererOptions(false).alpha).toBe(false)
  })

  it('prefers high-performance power on desktop, default GPU on mobile', () => {
    expect(getRendererOptions(true).powerPreference).toBe('default')
    expect(getRendererOptions(false).powerPreference).toBe('high-performance')
  })

  it('does not fail on major performance caveat', () => {
    expect(getRendererOptions(true).failIfMajorPerformanceCaveat).toBe(false)
  })
})
