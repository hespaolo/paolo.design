import { Fragment, type ReactNode } from 'react'

/**
 * Lightweight inline formatter for author-controlled i18n copy.
 * Converts markers into React nodes (no dangerouslySetInnerHTML):
 *   **bold**  -> <strong>
 *   __under__ -> <u>
 *   *italic* / _italic_ -> <em>
 * Newlines are preserved by `white-space: pre-line` on the container.
 */
const TOKEN = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/g

export function renderRichText(text?: string): ReactNode {
  if (!text) return text ?? null
  return text.split(TOKEN).map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (/^__[^_]+__$/.test(part)) return <u key={i}>{part.slice(2, -2)}</u>
    if (/^\*[^*]+\*$/.test(part) || /^_[^_]+_$/.test(part))
      return <em key={i}>{part.slice(1, -1)}</em>
    return <Fragment key={i}>{part}</Fragment>
  })
}
