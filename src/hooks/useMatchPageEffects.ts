import { useEffect } from 'react'
import { useScrollLock } from './useScrollLock'

export function useMatchPageEffects(routeDependency: string) {
  useScrollLock(routeDependency)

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
