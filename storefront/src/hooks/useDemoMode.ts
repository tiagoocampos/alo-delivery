import { useContext } from "react"
import { DemoModeContext } from "@/context/DemoModeContext"
import { hasDemoParam } from "@/lib/demoMode"

// true quando a URL tem `?demo=1` ou quando a loja é demo (`menu.tenant.isDemo`).
export function useDemoMode(): boolean {
  return useContext(DemoModeContext) || hasDemoParam()
}
