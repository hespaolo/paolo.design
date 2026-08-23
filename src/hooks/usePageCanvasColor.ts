import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Keeps the browser canvas the same colour as the page.
 *
 * `html` used to be painted black for every route. On iOS that black is what
 * shows in the strip the floating Safari bar sits on and in the overscroll
 * rubber band, so a cream page ended at a hard line with a foreign colour under
 * it, instead of running under the bar the way a plain document does. The colour
 * actually painted at the bottom edge of the page is copied up to `html` and
 * into `theme-color`, which is also what Safari tints its chrome with.
 *
 * Sampled from the rendered page rather than mapped by route: a table of
 * route-to-colour is one more thing to forget when a page changes its skin.
 */
const THEME_COLOR_SELECTOR = 'meta[name="theme-color"]'

// Fully opaque only. A translucent layer (the match tutorial veil, a glass
// panel) is not the colour of the page underneath it, and `theme-color` cannot
// carry an alpha anyway. Matching a trailing ", 0)" on any colour would also
// throw away plain black, which is half the site, hence the rgba() anchor.
const isOpaque = (color: string) => {
  if (!color || color === 'transparent') return false
  const alpha = /^rgba\(.*,\s*([\d.]+)\)$/.exec(color)
  return !alpha || Number(alpha[1]) === 1
}

/** Background of the element painted at a point, or of the first ancestor that has one. */
function backgroundAt(x: number, y: number): string | null {
  let element = document.elementFromPoint(x, y)
  while (element) {
    const color = getComputedStyle(element).backgroundColor
    if (isOpaque(color)) return color
    element = element.parentElement
  }
  return null
}

export function usePageCanvasColor() {
  const { pathname } = useLocation()

  useEffect(() => {
    const sample = () => {
      // Bottom corners, away from the centred floating action bar, which is
      // glass and would hand back its own translucent tint.
      const y = window.innerHeight - 2
      const top = backgroundAt(2, y) ?? backgroundAt(window.innerWidth - 2, y)
      if (!top) return

      // What the document ends on, which is a different colour from what it
      // starts on: the footer is black under a cream page. Scrolled to the
      // bottom, the strip below the last element showed the page colour instead,
      // as a pale line under the footer.
      const footer = document.querySelector('footer, .footer')
      const bottom = (footer && getComputedStyle(footer).backgroundColor) || top

      const root = document.documentElement
      root.style.setProperty('--page-canvas-top', top)
      root.style.setProperty('--page-canvas-bottom', isOpaque(bottom) ? bottom : top)
      // Two halves pinned to the viewport, not to the document: the rubber band
      // at the top shows the first colour, the strip under the Safari bar the
      // second, whatever the scroll position.
      root.style.backgroundImage =
        'linear-gradient(to bottom, var(--page-canvas-top) 0 50%, var(--page-canvas-bottom) 50% 100%)'
      root.style.backgroundAttachment = 'fixed'
      root.style.backgroundColor = top

      document.querySelector<HTMLMetaElement>(THEME_COLOR_SELECTOR)?.setAttribute('content', top)
    }

    // Sampled more than once on purpose. Every page but the home is a lazy
    // route: one frame after the URL changes the shell is up but the page
    // chunk, and with it the colour, can still be in flight, so a single read
    // would leave the canvas on the previous page's colour.
    const frame = requestAnimationFrame(sample)
    const timers = [150, 600, 1500].map(delay => window.setTimeout(sample, delay))

    return () => {
      cancelAnimationFrame(frame)
      timers.forEach(window.clearTimeout)
    }
  }, [pathname])
}
