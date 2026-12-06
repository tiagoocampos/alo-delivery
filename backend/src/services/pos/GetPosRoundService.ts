import { OrderNotFoundError } from "../../errors/order/OrderErrors.js";
import { PosRoundNotFoundError } from "../../errors/pos/PosErrors.js";
import prismaClient from "../../prisma/index.js";
import { assertPosPlan } from "./assertPosPlan.js";
import { posRoundItemSelect } from "./posRoundSelect.js";
import type { PosTx } from "./posTableHelpers.js";

export async function loadPosRound(tx: PosTx | typeof prismaClient, orderId: string, number: number) {
    const items = await tx.orderItem.findMany({
        where: { orderId, roundNumber: number },
        orderBy: [{ sentAt: "asc" }, { id: "asc" }],
        select: posRoundItemSelect
    });

    if (items.length === 0) {
        throw new PosRoundNotFoundError();
    }

    const { sentAt, waiterName, printRequestedAt, printedAt } = items[0]!;

    return { number, sentAt, waiterName, printRequestedAt, printedAt, items };
}

interface GetPosRoundServiceProps {
    tenantId: string;
    tableId: string;
    number: number;
}

// Dados para reimprimir uma rodada. Não grava nada.
class GetPosRoundService {
    async execute({ tenantId, tableId, number }: GetPosRoundServiceProps) {

        await assertPosPlan(tenantId);

        const table = await prismaClient.order.findFirst({
            where: { id: tableId, tenantId, origin: "balcao" },
            select: { id: true }
        });

        if (!table) {
            throw new OrderNotFoundError();
        }

        return loadPosRound(prismaClient, tableId, number);
    }
}

export { GetPosRoundService };
