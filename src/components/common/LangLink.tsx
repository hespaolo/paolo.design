import { memo } from 'react'
import { Link } from 'react-router-dom'
import type { LinkProps } from 'react-router-dom'
import { useI18n } from '../../i18n'

const LangLink = memo(function LangLink({ to, ...props }: LinkProps) {
  const { lang } = useI18n()
  const localizedTo = typeof to === 'string' && to.startsWith('/') ? `/${lang}${to}` : to
  return <Link to={localizedTo} {...props} />
})

export default LangLink
