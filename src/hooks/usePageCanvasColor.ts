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

/**
 * Writes `theme-color` by replacing the element, not by editing its content.
 *
 * Safari on iOS reads the tag when it parses the document and does not react to
 * a `content` attribute that changes afterwards: going from the match page back
 * to the home left its bars pink until a reload. Removing the tag and inserting
 * a fresh one is a parse, so the new colour lands on a client-side navigation
 * too. Chromium honours either form.
 */
function setThemeColor(color: string): void {
  const existing = document.querySelector<HTMLMetaElement>(THEME_COLOR_SELECTOR)
  if (existing?.content === color) return
  existing?.remove()
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.content = color
  document.head.appendChild(meta)
}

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

/**
 * The colour the page paints at its bottom edge.
 *
 * `elementFromPoint` at `innerHeight - 2` was the only probe, and on iOS with
 * the toolbar collapsing `innerHeight` can outgrow the layout viewport, so the
 * point fell outside it, the probe returned null and the hook gave up: coming
 * back from the match page the bars stayed match pink. Several probes, from
 * the visual viewport's edge upward, then the page container itself as the
 * last resort, so a route always lands on its own colour.
 */
function pageBottomColor(): string | null {
  const height = Math.min(window.innerHeight, window.visualViewport?.height ?? Infinity)
  const xs = [2, window.innerWidth - 2]
  for (const offset of [2, 40, 120]) {
    const y = Math.max(0, height - offset)
    for (const x of xs) {
      const color = backgroundAt(x, y)
      if (color) return color
    }
  }
  // Nothing hit: read the page container (main's first descendant that paints).
  let element: Element | null = document.querySelector('main')
  while (element) {
    const color = getComputedStyle(element).backgroundColor
    if (isOpaque(color)) return color
    element = element.firstElementChild
  }
  return null
}

export function usePageCanvasColor() {
  const { pathname } = useLocation()

  useEffect(() => {
    const sample = () => {
      // Bottom corners, away from the centred floating action bar, which is
      // glass and would hand back its own translucent tint.
      const top = pageBottomColor()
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
      // Two halves anchored to the document, not to the viewport: the rubber
      // band at the top shows the first colour, the strip past the last element
      // the second. It used to be `background-attachment: fixed`, which on iOS
      // repaints the whole root background on every scroll frame; the canvas is
      // only ever visible in the overscroll and behind the bars anyway.
      root.style.backgroundImage =
        'linear-gradient(to bottom, var(--page-canvas-top) 0 50%, var(--page-canvas-bottom) 50% 100%)'
      root.style.backgroundAttachment = 'scroll'
      root.style.backgroundColor = top

      setThemeColor(top)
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
