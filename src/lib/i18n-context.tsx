'use client'

import * as React from 'react'
import { translations, type Locale, type TranslationKey, t } from '@/lib/i18n'

export type LocaleContextType = {
  locale: Locale
  setLocale: (locale: Locale) => void
  translate: (key: TranslationKey) => string
}

const LocaleContext = React.createContext<LocaleContextType | undefined>(undefined)

export function LocaleProvider({
  children,
  defaultLocale = 'tr',
}: {
  children: React.ReactNode
  defaultLocale?: Locale
}) {
  const [locale, setLocaleState] = React.useState<Locale>(defaultLocale)

  React.useEffect(() => {
    const stored = localStorage.getItem('pilus-locale') as Locale | null
    if (stored === 'en' || stored === 'tr') {
      setLocaleState(stored)
    } else if (typeof navigator !== 'undefined') {
      const lang = navigator.language
      if (lang.startsWith('tr')) {
        setLocaleState('tr')
      }
    }
  }, [])

  const setLocale = React.useCallback((next: Locale) => {
    setLocaleState(next)
    localStorage.setItem('pilus-locale', next)
    document.documentElement.lang = next
  }, [])

  const translate = React.useCallback(
    (key: TranslationKey) => t(locale, key),
    [locale]
  )

  return (
    <LocaleContext.Provider value={{ locale, setLocale, translate }}>
      {children}
    </LocaleContext.Provider>
  )
}

export function useLocale(): LocaleContextType {
  const ctx = React.useContext(LocaleContext)
  if (!ctx) {
    throw new Error('useLocale must be used within a LocaleProvider')
  }
  return ctx
}
