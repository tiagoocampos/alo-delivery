import { CheckCircle2, Store } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { formatCents } from "@/lib/money"
import { LANDING_CONTACT_URL } from "@/lib/demoMode"
import type { CartItem } from "@/types"

// Retrato do carrinho no momento em que o visitante "finalizou" a demo.
export interface DemoOrder {
  items: CartItem[]
  subtotal: number
  deliveryFee: number
}

interface DemoOrderConfirmationProps {
  order: DemoOrder
  onNewOrder: () => void
}

function itemTitle(item: CartItem): string {
  return item.categorySizeId ? `${item.categoryName} ${item.categorySizeName ?? ""}`.trim() : (item.productName ?? "")
}

// Fim do fluxo na loja demo (landing): mesmo visual do "Pedido enviado!", mas
// deixa claro que nada foi enviado e convida a pedir a própria loja.
export function DemoOrderConfirmation({ order, onNewOrder }: DemoOrderConfirmationProps) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-3">
      <div className="flex flex-col items-center gap-1.5 pt-4 text-center">
        <CheckCircle2 className="size-10 text-accent-heading" />
        <h1 className="font-heading text-3xl text-accent-heading">Pedido de demonstração</h1>
        <p className="text-sm text-muted-foreground">
          É assim que o seu cliente vê o pedido. Nada foi enviado de verdade.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border p-3">
        <div className="flex flex-col gap-1">
          {order.items.map((item) => (
            <div key={item.key} className="flex justify-between gap-2 text-sm">
              <span>
                {item.quantity}x {itemTitle(item)}
                {item.variantName && <span className="text-muted-foreground"> · {item.variantName}</span>}
                {item.extraNames && item.extraNames.length > 0 && (
                  <span className="text-muted-foreground"> · {item.extraNames.join(", ")}</span>
                )}
                {item.flavorProductNames && item.flavorProductNames.length > 0 && (
                  <span className="text-muted-foreground"> · {item.flavorProductNames.join(", ")}</span>
                )}
                {item.categoryCrustName && (
                  <span className="text-muted-foreground"> · Borda: {item.categoryCrustName}</span>
                )}
                {item.removedIngredients && item.removedIngredients.length > 0 && (
                  <span className="block text-xs font-medium text-destructive">
                    Sem: {item.removedIngredients.join(", ")}
                  </span>
                )}
                {item.note && <span className="text-muted-foreground"> · Obs: {item.note}</span>}
              </span>
              <span className="tabular-nums text-muted-foreground">{formatCents(item.unitPrice * item.quantity)}</span>
            </div>
          ))}
        </div>

        <Separator />

        <div className="flex flex-col gap-1 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span>{formatCents(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Taxa de entrega</span>
            <span>{formatCents(order.deliveryFee)}</span>
          </div>
          <div className="flex justify-between font-semibold text-foreground">
            <span>Total</span>
            <span>{formatCents(order.subtotal + order.deliveryFee)}</span>
          </div>
        </div>
      </div>

      {/* Sai do iframe: a seção de contato abre na janela da landing. */}
      <Button asChild size="lg" className="w-full">
        <a href={LANDING_CONTACT_URL} target="_top">
          <Store className="size-4" />
          Quero uma loja assim
        </a>
      </Button>

      <Button onClick={onNewOrder} variant="outline" size="lg" className="w-full">
        Fazer outro pedido
      </Button>
    </div>
  )
}
