import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
}

/**
 * Traps keyboard focus inside `containerRef` while `active` is true:
 * moves focus into the container on activation, wraps Tab / Shift+Tab at the
 * edges, and restores focus to the previously focused element on deactivation.
 * (Pattern extracted from ExpandedProjectView.)
 *
 * Where focus lands depends on the container: one carrying `tabindex="-1"`
 * takes the focus itself, otherwise its first focusable child does. Prefer the
 * former for dialogs opened by tapping, because a scripted `.focus()` on a
 * control makes Safari paint its `:focus-visible` ring — a stray rectangle
 * around a menu entry nobody navigated to with a keyboard.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean) {
  const previousActiveElement = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!active) return
    previousActiveElement.current = document.activeElement as HTMLElement | null
    const el = containerRef.current
    if (!el) return

    const focusesItself = el.getAttribute('tabindex') === '-1'
    const target = focusesItself ? el : getFocusableElements(el)[0]
    if (target) {
      requestAnimationFrame(() => target.focus())
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !el.contains(document.activeElement)) return
      const focusable = getFocusableElements(el)
      if (focusable.length === 0) return
      const firstEl = focusable[0]
      const lastEl = focusable[focusable.length - 1]
      if (e.shiftKey) {
        // From the container itself there is nothing before the first child,
        // so Shift+Tab has to wrap to the end explicitly.
        if (document.activeElement === firstEl || document.activeElement === el) {
          e.preventDefault()
          lastEl.focus()
        }
      } else {
        if (document.activeElement === lastEl) {
          e.preventDefault()
          firstEl.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (previousActiveElement.current?.focus) {
        previousActiveElement.current.focus()
      }
    }
  }, [active, containerRef])
}
