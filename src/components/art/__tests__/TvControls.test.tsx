import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, screen, fireEvent } from '@testing-library/react'
import { renderWithProviders } from '../../../test/renderWithProviders'
import TvControls from '../TvControls'
import { seekVideo, __emit, __setState } from '../../../utils/video'

// The real module drives an HTMLVideoElement and a Three.js texture; here we only
// need the store side of it, plus a handle to push playback updates like the video
// element does through `timeupdate`.
vi.mock('../../../utils/video', () => {
  let state = { index: 0, label: 'Clip', isPlaying: true, currentTime: 0, duration: 60 }
  const listeners = new Set<(s: typeof state) => void>()
  return {
    TV_PLAYLIST: [
      { src: 'a.mp4', label: 'Clip' },
      { src: 'b.mp4', label: 'Altro' },
    ],
    getVideoState: () => state,
    subscribeVideo: (listener: (s: typeof state) => void) => {
      listeners.add(listener)
      listener(state)
      return () => listeners.delete(listener)
    },
    seekVideo: vi.fn(),
    togglePlayVideo: vi.fn(),
    nextVideo: vi.fn(),
    previousVideo: vi.fn(),
    __setState: (next: Partial<typeof state>) => {
      state = { ...state, ...next }
    },
    __emit: () => listeners.forEach(listener => listener(state)),
  }
})

const getSeek = () => screen.getByRole('slider') as HTMLInputElement

const pushPlayhead = (currentTime: number) =>
  act(() => {
    ;(__setState as (next: { currentTime: number }) => void)({ currentTime })
    ;(__emit as () => void)()
  })

describe('TvControls seek bar', () => {
  beforeEach(() => {
    pushPlayhead(0)
    vi.mocked(seekVideo).mockClear()
  })

  it('is exempt from the Art page scroll lock, which cancels touchmove elsewhere', () => {
    renderWithProviders(<TvControls />)
    // useScrollLock preventDefaults every touchmove outside [data-scrollable="true"],
    // and a cancelled touchmove kills the native drag of a range input.
    expect(getSeek()).toHaveAttribute('data-scrollable', 'true')
  })

  it('keeps the dragged position while the playhead keeps ticking', () => {
    renderWithProviders(<TvControls />)
    const seek = getSeek()

    fireEvent.pointerDown(seek)
    fireEvent.change(seek, { target: { value: '42' } })
    expect(seekVideo).toHaveBeenCalledWith(42)

    // The video reports its own position four times a second: it must not drag the
    // thumb back out from under the pointer.
    pushPlayhead(3)
    expect(seek.value).toBe('42')
  })

  it('follows the video again once the pointer is released', () => {
    renderWithProviders(<TvControls />)
    const seek = getSeek()

    fireEvent.pointerDown(seek)
    fireEvent.change(seek, { target: { value: '42' } })
    fireEvent.pointerUp(seek)

    pushPlayhead(7)
    expect(seek.value).toBe('7')
  })

  it('still seeks on a plain click, without a drag', () => {
    renderWithProviders(<TvControls />)
    fireEvent.change(getSeek(), { target: { value: '12' } })
    expect(seekVideo).toHaveBeenCalledWith(12)
  })
})
