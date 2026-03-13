import { render } from '@testing-library/react'
import type { RenderOptions } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { MemoryRouterProps } from 'react-router-dom'
import { I18nProvider } from '../i18n'
import { ExpansionProvider } from '../contexts/ExpansionContext'
import type { ReactNode } from 'react'

interface WrapperOptions {
  routerProps?: MemoryRouterProps
  lang?: 'en' | 'it' | 'dk'
}

function createWrapper({ routerProps, lang = 'en' }: WrapperOptions = {}) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <I18nProvider defaultLang={lang}>
        <ExpansionProvider>
          <MemoryRouter {...routerProps}>{children}</MemoryRouter>
        </ExpansionProvider>
      </I18nProvider>
    )
  }
}

export function renderWithProviders(
  ui: ReactNode,
  options?: WrapperOptions & Omit<RenderOptions, 'wrapper'>,
) {
  const { routerProps, lang, ...renderOptions } = options ?? {}
  return render(ui, {
    wrapper: createWrapper({ routerProps, lang }),
    ...renderOptions,
  })
}
