import { createContext, useContext, useState } from 'react'

const ProgramContext = createContext(null)

export function ProgramProvider({ children }) {
  const [currentProgram, setCurrentProgram] = useState(null)

  return (
    <ProgramContext.Provider value={{ currentProgram, setCurrentProgram }}>
      {children}
    </ProgramContext.Provider>
  )
}

export const useProgram = () => useContext(ProgramContext)
