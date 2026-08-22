import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import en from './en.json'
import dk from './dk.json'
import it from './it.json'

type Lang = 'en' | 'dk' | 'it'

type Resources = Record<string, string>

type Catalog = Record<Lang, Resources>

const catalog: Catalog = {
  en,
  dk,
  it,
}

type I18nContextValue = {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: string) => string
  available: Lang[]
}

const I18nContext = createContext<I18nContextValue | null>(null)

function getStoredLang(): Lang | null {
  const v = localStorage.getItem('lang')
  return v === 'en' || v === 'dk' || v === 'it' ? (v as Lang) : null
}

type ProviderProps = {
  children: ReactNode
  defaultLang?: Lang
  available?: Lang[]
}

export function I18nProvider({
  children,
  defaultLang = 'en',
  available = ['en', 'dk', 'it'],
}: ProviderProps) {
  const [lang, setLangState] = useState<Lang>(() => getStoredLang() ?? defaultLang)

  useEffect(() => {
    localStorage.setItem('lang', lang)
  }, [lang])

  const setLang = useCallback((l: Lang) => setLangState(l), [])

  const dict = useMemo(() => catalog[lang] || {}, [lang])

  const t = useCallback(
    (key: string) => {
      return dict[key] ?? key
    },
    [dict],
  )

  const value: I18nContextValue = useMemo(
    () => ({ lang, setLang, t, available }),
    [lang, setLang, t, available],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
