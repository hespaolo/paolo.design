export function track(eventName: string, params: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return
  window.gtag?.('event', eventName, params)
}

export function trackPageview(path: string, title?: string): void {
  if (typeof window === 'undefined') return
  window.gtag?.('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: title ?? document.title,
  })
}

export function trackClick(label: string, extra: Record<string, unknown> = {}): void {
  track('click', { label, ...extra })
}

export function trackSwipe(
  direction: 'left' | 'right',
  item: { id: number | string; title?: string },
): void {
  track('swipe_card', {
    direction,
    project_id: item.id,
    project_name: item.title ?? '',
  })
}
