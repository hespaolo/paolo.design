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
export function getToken(path: string): any {
  const keys = path.split('.')
  let value: any = tokens
  for (const key of keys) {
    value = value?.[key]
    if (value === undefined) {
      console.warn(`Design token not found: ${path}`)
      return undefined
    }
  }
  return value
}

/**
 * Convert design token object to CSS custom properties
 * Used for generating CSS variables from tokens
 */
export function tokensToCSSVars(prefix = '--dt'): string {
  const flatten = (obj: any, prefix = ''): Record<string, any> => {
    const result: Record<string, any> = {}
    for (const key in obj) {
      const value = obj[key]
      const newKey = prefix ? `${prefix}-${key}` : key
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        Object.assign(result, flatten(value, newKey))
      } else {
        result[newKey] = value
      }
    }
    return result
  }

  const flat = flatten(tokens)
  return Object.entries(flat)
    .map(([key, value]) => {
      const cssVar = `${prefix}-${key}`
      return `  ${cssVar}: ${typeof value === 'string' ? value : JSON.stringify(value)};`
    })
    .join('\n')
}

export default tokens

