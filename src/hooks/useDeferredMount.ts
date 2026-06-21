import { useEffect, useState } from 'react'

/**
 * Returns `false` on the first render and flips to `true` once the page has
 * painted and the main thread goes idle. Use it to gate heavy, non-critical
 * subtrees (e.g. the three.js sphere background) so their chunk fetch and
 * mount happen *after* first paint instead of competing with critical
 * resources on load — keeps LCP/TBT off the critical path.
 *
 * `requestIdleCallback` is still recent on iOS Safari, so we fall back to a
 * `setTimeout`. The rAF wrapper guarantees we wait for at least one paint
 * before scheduling the idle work.
 *
 * @param timeout max delay (ms) before mounting even if the thread never idles
 */
export function useDeferredMount(timeout = 2000): boolean {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let idleId: number | undefined
    const rafId = requestAnimationFrame(() => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(() => setReady(true), { timeout })
      } else {
        idleId = window.setTimeout(() => setReady(true), Math.min(timeout, 1200))
      }
    })

    return () => {
      cancelAnimationFrame(rafId)
      if (idleId === undefined) return
      if (typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId)
      } else {
        window.clearTimeout(idleId)
      }
    }
  }, [timeout])

  return ready
}
