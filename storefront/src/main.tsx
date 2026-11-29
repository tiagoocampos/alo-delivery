import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { ThemeProvider } from "next-themes"
import { Toaster } from "@/components/ui/sonner"
import { InstallPromptProvider } from "@/context/InstallPromptContext"
import { loadFonts } from "@/lib/fonts"
import { hasDemoParam, isEmbedded } from "@/lib/demoMode"
import "./index.css"
import App from "./App.tsx"

// Começa a baixar as fontes antes do primeiro render.
void loadFonts()

// Demo: sem manifest a página não fica instalável (sem beforeinstallprompt).
if (hasDemoParam()) document.getElementById("pwa-manifest")?.remove()

// Service worker (o mesmo script que o vite-plugin-pwa injetava). Não registra
// no modo demo nem dentro de iframe (vitrine da landing).
if (import.meta.env.PROD && "serviceWorker" in navigator && !hasDemoParam() && !isEmbedded()) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js", { scope: "/" })
  })
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <InstallPromptProvider>
        <BrowserRouter>
          <App />
          <Toaster position="top-center" />
        </BrowserRouter>
      </InstallPromptProvider>
    </ThemeProvider>
  </StrictMode>
)
