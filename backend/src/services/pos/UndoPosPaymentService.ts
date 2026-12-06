import { PosPaymentNotFoundError, PosTableNotOpenError } from "../../errors/pos/PosErrors.js";
import prismaClient from "../../prisma/index.js";
import { assertPosPlan } from "./assertPosPlan.js";
import { loadPosTableDetail, lockPosOrder } from "./posTableHelpers.js";

interface UndoPosPaymentServiceProps {
    tenantId: string;
    tableId: string;
    paymentId: string;
}

// Desfaz um pagamento enquanto a mesa está aberta. Apagar o pagamento já
// devolve os itens para "em aberto" (a chave estrangeira zera payment_id).
class UndoPosPaymentService {
    async execute({ tenantId, tableId, paymentId }: UndoPosPaymentServiceProps) {

        await assertPosPlan(tenantId);

        return prismaClient.$transaction(async (tx) => {
            const status = await lockPosOrder(tx, tenantId, tableId);

            if (status !== "aberta") {
                throw new PosTableNotOpenError();
            }

            const { count } = await tx.posPayment.deleteMany({
                where: { id: paymentId, orderId: tableId, tenantId }
            });

            if (count === 0) {
                throw new PosPaymentNotFoundError();
            }

            return loadPosTableDetail(tx, tenantId, tableId);
        });
    }
}

export { UndoPosPaymentService };
