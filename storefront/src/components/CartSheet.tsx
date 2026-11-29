import { useEffect, useState } from "react"
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react"
import { SheetShell } from "@/components/shell/SheetShell"
import { SheetFooter } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { CheckoutForm, type CheckoutFormValues } from "@/components/CheckoutForm"
import { formatAddressLine } from "@/lib/address"
import { formatCents } from "@/lib/money"
import { buildItemNote } from "@/lib/itemNote"
import { useCart } from "@/hooks/useCart"
import { useCustomerAuth } from "@/hooks/useCustomerAuth"
import { useDemoMode } from "@/hooks/useDemoMode"
import { isDemoStoreError } from "@/lib/demoMode"
import type { DemoOrder } from "@/components/DemoOrderConfirmation"
import { createOrder } from "@/services/storefront"
import { listAddresses } from "@/services/customer"
import type { Order } from "@/types"

interface CartSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  slug: string
  deliveryFee: number
  minimumOrderValue: number
  pixKey: string | null
  onOrderCreated: (order: Order) => void
  // Loja demo: o pedido não é enviado; a página mostra a tela de demonstração.
  onDemoOrder: (order: DemoOrder) => void
}

export function CartSheet({
  open,
  onOpenChange,
  slug,
  deliveryFee,
  minimumOrderValue,
  pixKey,
  onOrderCreated,
  onDemoOrder,
}: CartSheetProps) {
  const { items, subtotal, updateQuantity, removeItem, clear } = useCart()
  const { customer, isAuthenticated } = useCustomerAuth()
  const demo = useDemoMode()
  const remainingForMinimum = Math.max(0, minimumOrderValue - subtotal)
  const [step, setStep] = useState<"cart" | "checkout">("cart")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [defaultAddressLine, setDefaultAddressLine] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (!open || !isAuthenticated) return

    listAddresses(slug)
      .then((addresses) => {
        const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0]
        setDefaultAddressLine(defaultAddress ? formatAddressLine(defaultAddress) : undefined)
      })
      .catch(() => {})
  }, [open, isAuthenticated, slug])

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) setStep("cart")
    onOpenChange(nextOpen)
  }

  const finishDemoOrder = () => {
    onDemoOrder({ items, subtotal, deliveryFee })
    clear()
    setStep("cart")
    onOpenChange(false)
  }

  const handleCheckout = async (values: CheckoutFormValues) => {
    // Demo: nada vai para o backend; só a tela de demonstração.
    if (demo) {
      finishDemoOrder()
      return
    }

    setIsSubmitting(true)
    try {
      const order = await createOrder(slug, {
        ...values,
        items: items.map((item) =>
          item.categorySizeId
            ? {
                categorySizeId: item.categorySizeId,
                flavorProductIds: item.flavorProductIds ?? [],
                categoryCrustId: item.categoryCrustId,
                quantity: item.quantity,
                note: item.note,
              }
            : {
                productId: item.productId!,
                variantId: item.variantId,
                extraIds: item.extraIds,
                quantity: item.quantity,
                // Ingredientes retirados vão na 1ª linha do note ("SEM: ...").
                note: buildItemNote(item.removedIngredients, item.note),
              }
        ),
      })
      clear()
      setStep("cart")
      onOpenChange(false)
      onOrderCreated(order)
    } catch (error) {
      // Loja demo sem a flag no menu: o backend recusou com DEMO_STORE (sem toast).
      if (isDemoStoreError(error)) finishDemoOrder()
      // demais erros: já exibidos via toast no interceptor do axios
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <SheetShell open={open} onOpenChange={handleClose} title={step === "cart" ? "Seu pedido" : "Dados para entrega"}>

        {step === "cart" ? (
          <>
            <div className="flex flex-1 flex-col gap-3 px-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <ShoppingBag className="size-10 text-muted-foreground/50" strokeWidth={1.5} />
                  <p className="text-sm font-medium text-foreground">Seu carrinho está vazio</p>
                  <p className="text-xs text-muted-foreground">Adicione itens do cardápio para começar</p>
                  <Button className="mt-3" onClick={() => handleClose(false)}>
                    Ver cardápio
                  </Button>
                </div>
              ) : (
                items.map((item) => (
                  <div key={item.key} className="flex gap-3 rounded-xl border border-border p-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-medium">
                        {item.categorySizeId ? `${item.categoryName} ${item.categorySizeName}` : item.productName}
                      </span>
                      {item.variantName && (
                        <span className="text-xs text-muted-foreground">{item.variantName}</span>
                      )}
                      {item.removedIngredients && item.removedIngredients.length > 0 && (
                        <span className="text-xs font-medium text-destructive">
                          Sem: {item.removedIngredients.join(", ")}
                        </span>
                      )}
                      {item.extraNames && item.extraNames.length > 0 && (
                        <span className="text-xs text-muted-foreground">{item.extraNames.join(", ")}</span>
                      )}
                      {item.flavorProductNames && item.flavorProductNames.length > 0 && (
                        <span className="text-xs text-muted-foreground">{item.flavorProductNames.join(", ")}</span>
                      )}
                      {item.categoryCrustName && (
                        <span className="text-xs text-muted-foreground">Borda: {item.categoryCrustName}</span>
                      )}
                      {item.note && <span className="text-xs text-muted-foreground">Obs: {item.note}</span>}
                      <span className="text-sm font-extrabold tabular-nums text-accent-heading">
                        {formatCents(item.unitPrice * item.quantity)}
                      </span>
                    </div>

                    <div className="flex flex-col items-end justify-between">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => removeItem(item.key)}
                        aria-label="Remover item"
                      >
                        <Trash2 className="text-muted-foreground" />
                      </Button>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon-xs"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label="Diminuir quantidade"
                        >
                          <Minus />
                        </Button>
                        <span className="w-4 text-center text-sm">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon-xs"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          aria-label="Aumentar quantidade"
                        >
                          <Plus />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <SheetFooter className="gap-3">
                <Separator />
                <div className="flex flex-col gap-1 text-sm tabular-nums">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatCents(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Taxa de entrega</span>
                    <span>{formatCents(deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-foreground">
                    <span>Total</span>
                    <span>{formatCents(subtotal + deliveryFee)}</span>
                  </div>
                </div>
                {remainingForMinimum > 0 && (
                  <p className="text-xs text-destructive">
                    Faltam {formatCents(remainingForMinimum)} para o pedido mínimo de {formatCents(minimumOrderValue)}
                  </p>
                )}
                <Button
                  size="lg"
                  className="w-full"
                  disabled={remainingForMinimum > 0}
                  onClick={() => setStep("checkout")}
                >
                  Continuar
                </Button>
              </SheetFooter>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-4 px-4 pb-4">
            <CheckoutForm
              onSubmit={handleCheckout}
              isSubmitting={isSubmitting}
              defaultValues={{
                customerName: customer?.name,
                customerPhone: customer?.phone,
                address: defaultAddressLine,
              }}
              pixKey={pixKey}
              totalCents={subtotal + deliveryFee}
            />
            <Button variant="ghost" onClick={() => setStep("cart")} disabled={isSubmitting}>
              Voltar para o carrinho
            </Button>
          </div>
        )}
    </SheetShell>
  )
}
