import { memo, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Announces SPA route changes to screen readers. Waits a beat after each
 * pathname change so Helmet has flushed the new document.title.
 */
const RouteAnnouncer = memo(() => {
  const location = useLocation()
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    const id = window.setTimeout(() => {
      setAnnouncement(document.title)
    }, 500)
    return () => window.clearTimeout(id)
  }, [location.pathname])

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {announcement}
    </div>
  )
})

RouteAnnouncer.displayName = 'RouteAnnouncer'

export default RouteAnnouncer
