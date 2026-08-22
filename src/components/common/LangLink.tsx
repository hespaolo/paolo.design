import { memo, useCallback } from 'react'
import type { MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import type { LinkProps } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { trackClick } from '../../utils/analytics'

const LangLink = memo(function LangLink({ to, onClick, ...props }: LinkProps) {
  const { lang } = useI18n()
  const localizedTo = typeof to === 'string' && to.startsWith('/') ? `/${lang}${to}` : to

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      const destination = typeof localizedTo === 'string' ? localizedTo : ''
      trackClick(destination || 'nav-link', { source: 'lang-link', destination })
      onClick?.(event)
    },
    [localizedTo, onClick],
  )

  return <Link to={localizedTo} onClick={handleClick} {...props} />
})

export default LangLink
