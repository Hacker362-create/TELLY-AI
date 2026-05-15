import React, { createContext, useContext, useState } from 'react'

type SafeModeContextType = {
  safeMode: boolean
  toggle: () => void
}

const SafeModeContext = createContext<SafeModeContextType>({ safeMode: false, toggle: () => {} })

export const SafeModeProvider = ({ children }: { children: React.ReactNode }) => {
  const [safeMode, setSafeMode] = useState(false)
  return (
    <SafeModeContext.Provider value={{ safeMode, toggle: () => setSafeMode(s => !s) }}>
      {children}
    </SafeModeContext.Provider>
  )
}

export const useSafeMode = () => useContext(SafeModeContext)

export default SafeModeContext
