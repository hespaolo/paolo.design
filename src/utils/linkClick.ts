import type { MouseEvent } from 'react'

/**
 * True for the click a link handler may take over: the main button, no
 * modifier. Anything else (cmd/ctrl click, shift click, middle click) belongs
 * to the browser, so "open in a new tab" keeps working on links whose plain
 * click does something smarter than navigating.
 */
export const isPlainLeftClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
