import designTokens from '../design-tokens.json'

/**
 * Design Tokens Utility
 *
 * Centralized design system tokens following design token principles.
 * All styling values are organized by category with semantic naming.
 *
 * @example
 * // Access color tokens
 * tokens.color.semantic.text.primary
 * tokens.color.semantic.background.button.primary
 *
 * @example
 * // Access typography tokens
 * tokens.typography.fontSize.base
 * tokens.typography.fontWeight.bold
 *
 * @example
 * // Access spacing tokens
 * tokens.spacing.scale['5'] // 16px
 * tokens.spacing.component.button.paddingX
 *
 * @example
 * // Access layout tokens
 * tokens.layout.zIndex.navigation
 * tokens.layout.breakpoint.mobile
 *
 * @example
 * // Use in inline styles
 * <div style={{ color: tokens.color.semantic.text.primary }}>
 *
 * @example
 * // Use in CSS (via CSS custom properties in index.css)
 * color: var(--dt-color-semantic-text-primary);
 */
export const tokens = designTokens as typeof designTokens

/**
 * Get a nested token value by path string
 * @example getToken('color.semantic.text.primary')
 */
export function getToken(path: string): unknown {
  const keys = path.split('.')
  let value: unknown = tokens
  for (const key of keys) {
    value = (value as Record<string, unknown> | undefined)?.[key]
    if (value === undefined) {
      return undefined
    }
  }
  return value
}

export default tokens
