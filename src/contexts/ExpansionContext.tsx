import { createContext, useContext, useState, useMemo, useEffect } from 'react'
import type { ReactNode } from 'react'

interface ExpansionContextType {
  isExpanded: boolean
  setIsExpanded: (expanded: boolean) => void
}

const BODY_CLASS_EXPANDED = 'expanded-project-open'

const ExpansionContext = createContext<ExpansionContextType | undefined>(undefined)

export const ExpansionProvider = ({ children }: { children: ReactNode }) => {
  const [isExpanded, setIsExpanded] = useState(false)

  useEffect(() => {
    if (isExpanded) {
      document.body.classList.add(BODY_CLASS_EXPANDED)
    } else {
      document.body.classList.remove(BODY_CLASS_EXPANDED)
    }
    return () => document.body.classList.remove(BODY_CLASS_EXPANDED)
  }, [isExpanded])

  const value = useMemo(() => ({ isExpanded, setIsExpanded }), [isExpanded, setIsExpanded])

  return (
    <ExpansionContext.Provider value={value}>
      {children}
    </ExpansionContext.Provider>
  )
}

export const useExpansion = () => {
  const context = useContext(ExpansionContext)
  if (context === undefined) {
    throw new Error('useExpansion must be used within an ExpansionProvider')
  }
  return context
}

