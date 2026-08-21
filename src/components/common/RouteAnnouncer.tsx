import { memo, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

const ROUTE_TITLE_ATTR = 'data-route-title'

/**
 * Announces SPA route changes to screen readers.
 *
 * It deliberately does not read `document.title`: AnimatedTitle runs a marquee
 * over the tab title every second, so the document title is almost never the
 * page's actual name. Seo publishes the real title on <html data-route-title>
 * and this listens for that attribute instead — no timers, no races with lazy
 * route chunks, and never a marquee frame read out loud.
 */
const RouteAnnouncer = memo(() => {
  const location = useLocation()
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    const html = document.documentElement
    const read = () => {
      const title = html.getAttribute(ROUTE_TITLE_ATTR)
      if (title) setAnnouncement(title)
    }

    // The route's Seo may already have run (fast navigation) or may still be
    // inside a chunk that hasn't loaded yet — cover both.
    read()
    const observer = new MutationObserver(read)
    observer.observe(html, { attributes: true, attributeFilter: [ROUTE_TITLE_ATTR] })
    return () => observer.disconnect()
  }, [location.pathname])

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {announcement}
    </div>
  )
})

RouteAnnouncer.displayName = 'RouteAnnouncer'

export default RouteAnnouncer
