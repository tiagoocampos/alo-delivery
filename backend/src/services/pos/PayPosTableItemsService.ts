import {
    PosItemAlreadyPaidError,
    PosItemNotFoundError,
    PosPaymentQuantityError,
    PosTableNotOpenError
} from "../../errors/pos/PosErrors.js";
import prismaClient from "../../prisma/index.js";
import { assertPosPlan } from "./assertPosPlan.js";
import { createPosPayment, payableLineSelect } from "./posPaymentHelpers.js";
import { loadPosTableDetail, lockPosOrder } from "./posTableHelpers.js";

type PosPaymentMethod = "dinheiro" | "pix" | "cartao_debito" | "cartao_credito";

interface PayPosTableItemsServiceProps {
    tenantId: string;
    tableId: string;
    paymentMethod: PosPaymentMethod;
    clientId?: string | undefined;
    items: { itemId: string; quantity?: number | undefined }[];
}

// Paga alguns itens da mesa; o resto continua em aberto. Tudo em uma
// transação: ou paga todos os itens pedidos, ou nenhum.
class PayPosTableItemsService {
    async execute({ tenantId, tableId, paymentMethod, clientId, items }: PayPosTableItemsServiceProps) {

        await assertPosPlan(tenantId);

        return prismaClient.$transaction(async (tx) => {
            // Também é a checagem de tenant: mesa de outra loja dá 404.
            const status = await lockPosOrder(tx, tenantId, tableId);

            if (status !== "aberta") {
                throw new PosTableNotOpenError();
            }

            // Reenvio do mesmo pagamento (falha de rede): não paga de novo.
            if (clientId) {
                const existing = await tx.posPayment.findFirst({
                    where: { orderId: tableId, clientId },
                    select: { id: true }
                });

                if (existing) {
                    return loadPosTableDetail(tx, tenantId, tableId);
                }
            }

            // Só itens desta mesa.
            const lines = await tx.orderItem.findMany({
                where: { orderId: tableId, id: { in: items.map(item => item.itemId) } },
                select: payableLineSelect
            });
            const linesById = new Map(lines.map(line => [line.id, line]));

            const selection = items.map(item => {
                const line = linesById.get(item.itemId);

                if (!line) {
                    throw new PosItemNotFoundError();
                }

                if (line.paymentId !== null) {
                    throw new PosItemAlreadyPaidError();
                }

                const quantity = item.quantity ?? line.quantity;

                if (quantity > line.quantity) {
                    throw new PosPaymentQuantityError();
                }

                return { line, quantity };
            });

            await createPosPayment(tx, { tenantId, orderId: tableId, paymentMethod, clientId, selection });

            return loadPosTableDetail(tx, tenantId, tableId);
        });
    }
}

export { PayPosTableItemsService };
