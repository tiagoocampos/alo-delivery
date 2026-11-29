import { useDemoMode } from "@/hooks/useDemoMode"

const ALO_DELIVERY_LANDING_URL = import.meta.env.VITE_ALO_DELIVERY_LANDING_URL

interface StoreBrandLogoProps {
  className?: string
}

// Mostrado no lugar da logo do lojista quando o plano é básico — clicável,
// abre a landing page do Alô Delivery em nova aba. Usa o símbolo oficial do
// kit de marca (fundo transparente), nunca uma logo recriada.
export function StoreBrandLogo({ className }: StoreBrandLogoProps) {
  const demo = useDemoMode()

  return (
    <a href={ALO_DELIVERY_LANDING_URL} target={demo ? "_top" : "_blank"} rel="noreferrer" aria-label="Conheça o Alô Delivery">
      <img src="/brand/symbol.png" alt="" className={className} />
    </a>
  )
}
