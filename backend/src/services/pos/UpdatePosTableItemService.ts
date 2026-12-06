import { PosItemAlreadyPaidError, PosItemNotFoundError, PosTableNotOpenError } from "../../errors/pos/PosErrors.js";
import prismaClient from "../../prisma/index.js";
import { assertPosPlan } from "./assertPosPlan.js";
import { loadPosTableDetail, lockPosOrder, recalculateTableTotals } from "./posTableHelpers.js";

interface UpdatePosTableItemServiceProps {
    tenantId: string;
    tableId: string;
    itemId: string;
    quantity: number;
}

class UpdatePosTableItemService {
    async execute({ tenantId, tableId, itemId, quantity }: UpdatePosTableItemServiceProps) {

        await assertPosPlan(tenantId);

        return prismaClient.$transaction(async (tx) => {
            const status = await lockPosOrder(tx, tenantId, tableId);

            if (status !== "aberta") {
                throw new PosTableNotOpenError();
            }

            // Escopo pela mesa: item de outra mesa/tenant cai em 404.
            const item = await tx.orderItem.findFirst({
                where: { id: itemId, orderId: tableId },
                select: { paymentId: true }
            });

            if (!item) {
                throw new PosItemNotFoundError();
            }

            if (item.paymentId !== null) {
                throw new PosItemAlreadyPaidError();
            }

            await tx.orderItem.update({
                where: { id: itemId },
                data: { quantity }
            });

            await recalculateTableTotals(tx, tableId);

            return loadPosTableDetail(tx, tenantId, tableId);
        });
    }
}

export { UpdatePosTableItemService };
