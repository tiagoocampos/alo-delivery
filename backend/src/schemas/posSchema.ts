import { z } from "zod";

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Data inválida, use o formato AAAA-MM-DD" });

const quantity = z
    .number()
    .int({ message: "A quantidade deve ser um número inteiro" })
    .min(1, { message: "A quantidade mínima é 1" })
    .max(99, { message: "A quantidade máxima é 99" });

const paymentMethod = z.enum(["dinheiro", "pix", "cartao_debito", "cartao_credito"], {
    message: "Forma de pagamento inválida"
});

const reason = z
    .string()
    .trim()
    .min(1, { message: "O motivo do cancelamento é obrigatório" })
    .max(200, { message: "O motivo deve ter no máximo 200 caracteres" });

const productPosItemSchema = z.object({
    type: z.literal("product"),
    productId: z.string().uuid({ message: "Produto inválido" }),
    variantId: z.string().uuid({ message: "Variação inválida" }).optional(),
    extraIds: z.array(z.string().uuid({ message: "Adicional inválido" })).optional(),
    quantity,
});

// Item avulso (cigarro, pizza, qualquer coisa fora do cadastro): único caso em
// que o preço vem do cliente, em centavos.
const customPosItemSchema = z.object({
    type: z.literal("custom"),
    name: z
        .string()
        .trim()
        .min(1, { message: "O nome do item é obrigatório" })
        .max(80, { message: "O nome do item deve ter no máximo 80 caracteres" }),
    unitPrice: z
        .number()
        .int({ message: "O preço deve ser um inteiro em centavos" })
        .min(1, { message: "O preço deve ser maior que zero" })
        .max(10000000, { message: "O preço excede o limite permitido" }),
    quantity,
});

// Item do PDV: usado na venda rápida e na adição de item à mesa.
const posItemSchema = z.discriminatedUnion("type", [productPosItemSchema, customPosItemSchema]);

const tableIdParam = z.string().uuid({ message: "Mesa inválida" });

// Rodada de mesa: os mesmos itens do PDV mais pizza, cada um com observação.
const note = z.string().trim().max(300, { message: "A observação deve ter no máximo 300 caracteres" }).optional();

const sizePosItemSchema = z.object({
    type: z.literal("size"),
    categorySizeId: z.string().uuid({ message: "Tamanho inválido" }),
    flavorProductIds: z
        .array(z.string().uuid({ message: "Sabor inválido" }))
        .min(1, { message: "Escolha pelo menos 1 sabor" })
        .max(8, { message: "Sabores demais em um item" }),
    categoryCrustId: z.string().uuid({ message: "Borda inválida" }).optional(),
    quantity,
});

const roundItemSchema = z.discriminatedUnion("type", [
    productPosItemSchema.extend({ note }),
    customPosItemSchema.extend({ note }),
    sizePosItemSchema.extend({ note }),
]);

/* ---------------------------------------------------------------------------
 * Venda rápida (sem mesa)
 * ------------------------------------------------------------------------ */
export const createPosSaleSchema =
    z.object({
        body: z.object({
            clientId: z.string().uuid({ message: "Identificador da venda inválido" }).optional(),
            paymentMethod,
            items: z
                .array(posItemSchema)
                .min(1, { message: "A venda precisa de pelo menos um item" })
                .max(100, { message: "A venda pode ter no máximo 100 itens" }),
        })
    })

export const listPosSalesSchema =
    z.object({
        query: z.object({
            date: dateOnly.optional(),
        })
    })

export const cancelPosSaleSchema =
    z.object({
        params: z.object({
            id: z.string().uuid({ message: "Venda inválida" }),
        }),
        body: z.object({
            reason,
        })
    })

/* ---------------------------------------------------------------------------
 * Mesas (comandas)
 * ------------------------------------------------------------------------ */
export const openPosTableSchema =
    z.object({
        body: z.object({
            label: z
                .string()
                .trim()
                .min(1, { message: "O nome da mesa é obrigatório" })
                .max(30, { message: "O nome da mesa deve ter no máximo 30 caracteres" }),
        })
    })

export const getPosTableSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
        })
    })

export const addPosTableItemSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
        }),
        body: posItemSchema
    })

export const updatePosTableItemSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
            itemId: z.string().uuid({ message: "Item inválido" }),
        }),
        body: z.object({
            quantity,
        })
    })

export const removePosTableItemSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
            itemId: z.string().uuid({ message: "Item inválido" }),
        })
    })

export const closePosTableSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
        }),
        // Sem forma de pagamento: só fecha se não houver item em aberto.
        body: z.object({
            paymentMethod: paymentMethod.optional(),
        }).optional()
    })

export const addPosRoundSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
        }),
        body: z.object({
            clientId: z.string().uuid({ message: "Identificador da rodada inválido" }).optional(),
            items: z
                .array(roundItemSchema)
                .min(1, { message: "A rodada precisa de pelo menos um item" })
                .max(50, { message: "A rodada pode ter no máximo 50 itens" }),
        })
    })

export const getPosRoundSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
            number: z.string().regex(/^\d{1,4}$/, { message: "Rodada inválida" }),
        })
    })

const roundParams = z.object({
    id: tableIdParam,
    number: z.string().regex(/^\d{1,4}$/, { message: "Rodada inválida" }),
});

const claimId = z.string().uuid({ message: "Identificador da impressão inválido" });

export const claimPosRoundPrintSchema =
    z.object({
        params: roundParams,
        body: z.object({ claimId })
    })

export const posRoundPrintedSchema =
    z.object({
        params: roundParams,
        body: z.object({ claimId: claimId.optional() }).optional()
    })

export const payPosTableItemsSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
        }),
        body: z.object({
            paymentMethod,
            clientId: z.string().uuid({ message: "Identificador do pagamento inválido" }).optional(),
            // Sem "quantity" paga a linha inteira.
            items: z
                .array(z.object({
                    itemId: z.string().uuid({ message: "Item inválido" }),
                    quantity: quantity.optional(),
                }))
                .min(1, { message: "Selecione pelo menos um item" })
                .max(200, { message: "Muitos itens em um só pagamento" })
                .refine(items => new Set(items.map(item => item.itemId)).size === items.length, {
                    message: "Há itens repetidos no pagamento"
                }),
        })
    })

export const undoPosPaymentSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
            paymentId: z.string().uuid({ message: "Pagamento inválido" }),
        })
    })

export const discardPosTableSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
        })
    })

export const cancelPosTableSchema =
    z.object({
        params: z.object({
            id: tableIdParam,
        }),
        body: z.object({
            reason,
        })
    })
