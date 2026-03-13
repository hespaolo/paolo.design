import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import type { NavigateOptions } from 'react-router-dom'
import { useI18n } from '../i18n'

export function useLangNavigate() {
  const navigate = useNavigate()
  const { lang } = useI18n()

  return useCallback(
    (to: string | number, options?: NavigateOptions) => {
      if (typeof to === 'number') {
        navigate(to)
      } else if (to.startsWith('/')) {
        navigate(`/${lang}${to}`, options)
      } else {
        navigate(to, options)
      }
    },
    [navigate, lang],
  )
}
