import { useEffect, useLayoutEffect } from 'react'

/**
 * Locks the document to a non-scrolling, fullscreen page.
 *
 * Needed because the shell is taller than the visual viewport on mobile:
 * #root/.app are min-height 100dvh but the body adds env(safe-area-inset-top),
 * so without a lock iOS leaves ~100-160px of parasitic scroll. Swiping from a
 * pass-through area (navbar, gradient overlay) then shifts the page while the
 * position:fixed overlays stay put, which reads as a broken layout.
 *
 * Elements that must stay scrollable inside a locked page opt out with
 * `data-scrollable="true"`.
 */
export function useScrollLock(routeDependency: string) {
  useLayoutEffect(() => {
    resetScrollPosition()
  }, [routeDependency])

  useEffect(() => {
    resetScrollPosition()

    const originalBodyOverflow = document.body.style.overflow
    const originalHtmlOverflow = document.documentElement.style.overflow
    const originalBodyPosition = document.body.style.position
    const originalBodyTop = document.body.style.top
    const originalBodyWidth = document.body.style.width

    const applyScrollLock = () => {
      document.body.style.overflow = 'hidden'
      document.documentElement.style.overflow = 'hidden'
      document.body.style.position = 'fixed'
      document.body.style.top = '0'
      document.body.style.width = '100%'
    }

    const releaseScrollLock = () => {
      document.body.style.overflow = originalBodyOverflow
      document.documentElement.style.overflow = originalHtmlOverflow
      document.body.style.position = originalBodyPosition
      document.body.style.top = originalBodyTop
      document.body.style.width = originalBodyWidth
    }

    applyScrollLock()

    // The navbar clears body.style.overflow when its menu closes, which would
    // silently drop the lock. Re-assert it whenever the body style changes.
    const styleObserver = new MutationObserver(() => {
      if (document.body.style.overflow !== 'hidden' || document.body.style.position !== 'fixed') {
        applyScrollLock()
      }
    })
    styleObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] })

    const handleScroll = () => {
      resetScrollPosition()
    }

    const handleTouchMove = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-scrollable="true"]')) {
        event.preventDefault()
        resetScrollPosition()
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: false, capture: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true })

    return () => {
      styleObserver.disconnect()
      releaseScrollLock()
      window.removeEventListener('scroll', handleScroll, { capture: true })
      window.removeEventListener('touchmove', handleTouchMove, { capture: true })
    }
  }, [routeDependency])
}

function resetScrollPosition() {
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  document.documentElement.scrollTop = 0
  document.body.scrollTop = 0
}
