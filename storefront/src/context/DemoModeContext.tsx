import { createContext, type ReactNode } from "react"

// eslint-disable-next-line react-refresh/only-export-components
export const DemoModeContext = createContext(false)

// A página da loja decide (`?demo=1` ou `tenant.isDemo`) e repassa para baixo.
export function DemoModeProvider({ value, children }: { value: boolean; children: ReactNode }) {
  return <DemoModeContext.Provider value={value}>{children}</DemoModeContext.Provider>
}
