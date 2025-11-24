import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'

interface ExpansionContextType {
  isExpanded: boolean
  setIsExpanded: (expanded: boolean) => void
}

const ExpansionContext = createContext<ExpansionContextType | undefined>(undefined)

export const ExpansionProvider = ({ children }: { children: ReactNode }) => {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <ExpansionContext.Provider value={{ isExpanded, setIsExpanded }}>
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

