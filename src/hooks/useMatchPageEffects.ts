import { useEffect, useLayoutEffect } from 'react'

function resetScrollPosition() {
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  document.documentElement.scrollTop = 0
  document.body.scrollTop = 0
}

export function useMatchPageEffects(routeDependency: string) {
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

    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    document.body.style.position = 'fixed'
    document.body.style.top = '0'
    document.body.style.width = '100%'

    let rafId: number | null = null
    const checkpointTimeouts = [250, 500, 1000, 1500].map((time) =>
      window.setTimeout(() => {
        resetScrollPosition()
      }, time)
    )

    const startTime = performance.now()
    const cssLockDuration = 200
    const monitoringDuration = 1500

    const releaseScrollLock = () => {
      document.body.style.overflow = originalBodyOverflow
      document.documentElement.style.overflow = originalHtmlOverflow
      document.body.style.position = originalBodyPosition
      document.body.style.top = originalBodyTop
      document.body.style.width = originalBodyWidth
    }

    const enforceScrollLock = () => {
      resetScrollPosition()

      const elapsed = performance.now() - startTime
      if (elapsed >= cssLockDuration) {
        releaseScrollLock()
      }

      if (elapsed < monitoringDuration) {
        rafId = requestAnimationFrame(enforceScrollLock)
      }
    }

    const handleScroll = () => {
      resetScrollPosition()
    }

    const handleTouchMove = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null
      const scrollableParent = target?.closest('[data-scrollable="true"]')
      if (!scrollableParent) {
        event.preventDefault()
        resetScrollPosition()
      }
    }

    rafId = requestAnimationFrame(enforceScrollLock)
    window.addEventListener('scroll', handleScroll, { passive: false, capture: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true })

    return () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId)
      }

      checkpointTimeouts.forEach((timeout) => clearTimeout(timeout))
      releaseScrollLock()
      window.removeEventListener('scroll', handleScroll, { capture: true })
      window.removeEventListener('touchmove', handleTouchMove, { capture: true })
    }
  }, [routeDependency])

  useEffect(() => {
    document.body.classList.add('match-page')
    document.documentElement.setAttribute('data-darkreader-mode', 'disabled')
    document.documentElement.style.colorScheme = 'light only'

    const preventDocumentScroll = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-scrollable="true"]')) {
        event.preventDefault()
      }
    }

    document.addEventListener('touchmove', preventDocumentScroll, { passive: false })

    return () => {
      document.body.classList.remove('match-page')
      document.removeEventListener('touchmove', preventDocumentScroll)
      document.documentElement.removeAttribute('data-darkreader-mode')
      document.documentElement.style.colorScheme = ''
    }
  }, [])
}
