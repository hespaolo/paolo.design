import { createContext, useContext, useState, useMemo } from 'react'
import type { ReactNode } from 'react'

interface ExpansionContextType {
  isExpanded: boolean
  setIsExpanded: (expanded: boolean) => void
}

const ExpansionContext = createContext<ExpansionContextType | undefined>(undefined)

export const ExpansionProvider = ({ children }: { children: ReactNode }) => {
  const [isExpanded, setIsExpanded] = useState(false)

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

