import { z } from "zod";
import { phoneSchema } from "./sharedSchema.js";

const orderStatus = z.enum(["novo", "preparo", "transporte", "entregue", "cancelado"]);

const normalOrderItemSchema = z.object({
    productId: z.string().uuid({ message: "Produto inválido" }),
    variantId: z.string().uuid({ message: "Variação inválida" }).optional(),
    extraIds: z.array(z.string().uuid({ message: "Adicional inválido" })).optional(),
    quantity: z.number().int().positive({ message: "A quantidade deve ser maior que zero" }),
    note: z.string().optional(),
});

const sizeOrderItemSchema = z.object({
    categorySizeId: z.string().uuid({ message: "Tamanho inválido" }),
    flavorProductIds: z
        .array(z.string().uuid({ message: "Sabor inválido" }))
        .min(1, { message: "Escolha pelo menos um sabor" }),
    categoryCrustId: z.string().uuid({ message: "Borda inválida" }).optional(),
    quantity: z.number().int().positive({ message: "A quantidade deve ser maior que zero" }),
    note: z.string().optional(),
});

export const createOrderSchema =
    z.object({
        params: z.object({
            slug: z.string().min(1, { message: "A loja é obrigatória" }),
        }),
        body: z.object({
            customerName: z.string().min(1, { message: "O nome do cliente é obrigatório" }),
            customerPhone: phoneSchema,
            address: z.string().min(1, { message: "O endereço de entrega é obrigatório" }),
            paymentMethod: z.enum(["pix_manual", "na_entrega"], {
                message: "Forma de pagamento inválida"
            }),
            items: z
                .array(z.union([normalOrderItemSchema, sizeOrderItemSchema]))
                .min(1, { message: "O pedido precisa de pelo menos um item" }),
        })
    })

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Data inválida, use o formato AAAA-MM-DD" });

export const listOrdersSchema =
    z.object({
        query: z.object({
            status: orderStatus.optional(),
            date: dateOnly.optional(),
            origin: z.enum(["online", "balcao", "all"]).optional(),
        })
    })

export const getOrdersSummarySchema =
    z.object({
        query: z.object({
            date: dateOnly.optional(),
        })
    })

export const getOrderDetailSchema =
    z.object({
        params: z.object({
            id: z.string().uuid({ message: "Pedido inválido" }),
        })
    })

export const updateOrderStatusSchema =
    z.object({
        params: z.object({
            id: z.string().uuid({ message: "Pedido inválido" }),
        }),
        body: z.object({
            status: orderStatus,
        })
    })

export const createOrderPushSubscriptionSchema =
    z.object({
        params: z.object({
            slug: z.string().min(1, { message: "A loja é obrigatória" }),
            orderId: z.string().uuid({ message: "Pedido inválido" }),
        }),
        body: z.object({
            endpoint: z.string().min(1, { message: "Endpoint é obrigatório" }),
            keys: z.object({
                p256dh: z.string().min(1, { message: "Chave p256dh é obrigatória" }),
                auth: z.string().min(1, { message: "Chave auth é obrigatória" }),
            }),
        })
    })

// Pedido lançado pelo lojista no painel (cliente que ligou ou chamou no WhatsApp).
// Itens no mesmo formato do storefront; o preço é sempre recalculado no servidor.
export const createManualOrderSchema =
    z.object({
        body: z.object({
            // Gerado pelo painel: reenvio do mesmo pedido (falha de rede) não duplica.
            clientId: z.string().uuid({ message: "Identificador inválido" }).optional(),
            deliveryType: z.enum(["delivery", "pickup"], { message: "Escolha Entrega ou Retirada" }),
            customerName: z.string().trim().min(1, { message: "O nome do cliente é obrigatório" }).max(120),
            customerPhone: phoneSchema,
            address: z.string().trim().max(300, { message: "Endereço muito longo" }).optional(),
            paymentMethod: z.enum(["dinheiro", "pix", "cartao_debito", "cartao_credito"], {
                message: "Forma de pagamento inválida"
            }),
            changeFor: z.number().int().positive({ message: "Valor do troco inválido" }).max(100_000_000).optional(),
            note: z.string().trim().max(500, { message: "A observação pode ter até 500 caracteres" }).optional(),
            // Taxa ajustada pelo lojista. Sem ela, vale a taxa da loja.
            deliveryFee: z.number().int().min(0, { message: "Taxa inválida" }).max(10_000_000).optional(),
            items: z
                .array(z.union([normalOrderItemSchema, sizeOrderItemSchema]))
                .min(1, { message: "O pedido precisa de pelo menos um item" })
                .max(100, { message: "O pedido pode ter no máximo 100 itens" }),
        }).refine((body) => body.deliveryType === "pickup" || Boolean(body.address), {
            message: "O endereço de entrega é obrigatório",
            path: ["address"],
        })
    })
