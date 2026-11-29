import { isAxiosError } from "axios"

// Modo demonstração: a landing do Alô Delivery mostra uma loja demo dentro de
// um iframe. Nada aqui usa storage — num iframe de outro domínio ele pode
// estar bloqueado ou particionado (Safari). O parâmetro é lido uma vez, ao
// carregar, e fica só em memória.

function readDemoParam(): boolean {
  try {
    return new URLSearchParams(window.location.search).get("demo") === "1"
  } catch {
    return false
  }
}

const DEMO_PARAM = readDemoParam()

// `?demo=1` na URL de entrada (a landing sempre manda).
export function hasDemoParam(): boolean {
  return DEMO_PARAM
}

// A página está dentro de um iframe? Se o navegador nem deixa perguntar, está.
export function isEmbedded(): boolean {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
}

const LANDING_URL = (import.meta.env.VITE_ALO_DELIVERY_LANDING_URL ?? "").replace(/\/+$/, "")

// Seção de contato da landing ("Quero uma loja assim").
export const LANDING_CONTACT_URL = `${LANDING_URL}/#contato`

// O backend recusa ações de verdade (pedido, cadastro, login, push) nas lojas
// demo com 403 + code "DEMO_STORE".
export function isDemoStoreError(error: unknown): boolean {
  if (!isAxiosError(error) || error.response?.status !== 403) return false
  const data: unknown = error.response.data
  return typeof data === "object" && data !== null && (data as { code?: unknown }).code === "DEMO_STORE"
}
