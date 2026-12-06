import type { PaymentMethod } from "../../generated/prisma/enums.js";
import { sumPosItems } from "./buildPosItems.js";
import type { PosTx } from "./posTableHelpers.js";

export const payableLineSelect = {
    id: true,
    productId: true,
    variantId: true,
    name: true,
    quantity: true,
    unitPrice: true,
    note: true,
    paymentId: true,
    categorySizeId: true,
    categoryCrustId: true,
    roundNumber: true,
    roundClientId: true,
    sentAt: true,
    sentByUserId: true,
    waiterName: true,
    printRequestedAt: true,
    printClaimId: true,
    printClaimedAt: true,
    printedAt: true,
    flavors: { select: { productId: true, productName: true } },
    extras: { select: { productExtraId: true, name: true, price: true } }
} as const;

export interface PayableLine {
    id: string;
    productId: string | null;
    variantId: string | null;
    name: string | null;
    quantity: number;
    unitPrice: number;
    note: string | null;
    categorySizeId: string | null;
    categoryCrustId: string | null;
    roundNumber: number | null;
    roundClientId: string | null;
    sentAt: Date | null;
    sentByUserId: string | null;
    waiterName: string | null;
    printRequestedAt: Date | null;
    printClaimId: string | null;
    printClaimedAt: Date | null;
    printedAt: Date | null;
    flavors: { productId: string; productName: string }[];
    extras: { productExtraId: string; name: string; price: number }[];
}

interface CreatePosPaymentProps {
    tenantId: string;
    orderId: string;
    paymentMethod: PaymentMethod;
    clientId?: string | undefined;
    // quantity = quantas unidades da linha estão sendo pagas.
    selection: { line: PayableLine; quantity: number }[];
}

// Registra um pagamento e marca os itens como pagos. Sempre dentro de uma
// transação com a mesa travada (lockPosOrder). O valor sai dos preços gravados.
export async function createPosPayment(
    tx: PosTx,
    { tenantId, orderId, paymentMethod, clientId, selection }: CreatePosPaymentProps
) {
    const amount = sumPosItems(selection.map(({ line, quantity }) => ({ unitPrice: line.unitPrice, quantity })));

    const payment = await tx.posPayment.create({
        data: { tenantId, orderId, paymentMethod, amount, clientId: clientId ?? null },
        select: { id: true }
    });

    for (const { line, quantity } of selection) {
        if (quantity === line.quantity) {
            await tx.orderItem.update({ where: { id: line.id }, data: { paymentId: payment.id } });
            continue;
        }

        // Pagou só parte das unidades: a linha se divide. A original fica com o
        // que continua em aberto e nasce uma igual, já paga, com o restante.
        await tx.orderItem.update({
            where: { id: line.id },
            data: { quantity: line.quantity - quantity }
        });

        await tx.orderItem.create({
            data: {
                orderId,
                productId: line.productId,
                variantId: line.variantId,
                name: line.name,
                unitPrice: line.unitPrice,
                note: line.note,
                categorySizeId: line.categorySizeId,
                categoryCrustId: line.categoryCrustId,
                roundNumber: line.roundNumber,
                roundClientId: line.roundClientId,
                sentAt: line.sentAt,
                sentByUserId: line.sentByUserId,
                waiterName: line.waiterName,
                printRequestedAt: line.printRequestedAt,
                printClaimId: line.printClaimId,
                printClaimedAt: line.printClaimedAt,
                printedAt: line.printedAt,
                flavors: { create: line.flavors },
                quantity,
                paymentId: payment.id,
                extras: { create: line.extras }
            }
        });
    }
}

// "Pagar tudo": todos os itens ainda em aberto, em uma forma de pagamento.
export async function payOpenItems(tx: PosTx, tenantId: string, orderId: string, paymentMethod: PaymentMethod) {
    const lines = await tx.orderItem.findMany({
        where: { orderId, paymentId: null },
        select: payableLineSelect
    });

    await createPosPayment(tx, {
        tenantId,
        orderId,
        paymentMethod,
        selection: lines.map(line => ({ line, quantity: line.quantity }))
    });
}
