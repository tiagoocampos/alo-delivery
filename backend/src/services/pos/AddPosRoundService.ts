import { PosTableItemLimitReachedError, PosTableNotOpenError, PosWaiterCustomItemError } from "../../errors/pos/PosErrors.js";
import prismaClient from "../../prisma/index.js";
import { assertPosPlan } from "./assertPosPlan.js";
import { buildPosItems, type PosItemInput } from "./buildPosItems.js";
import { buildPosSizeItems, type SizePosItemInput } from "./buildPosSizeItems.js";
import { loadPosRound } from "./GetPosRoundService.js";
import {
    loadPosTableDetail,
    lockPosOrder,
    MAX_TABLE_ITEMS,
    recalculateTableTotals
} from "./posTableHelpers.js";

export type PosRoundItemInput = (PosItemInput | SizePosItemInput) & { note?: string | undefined };

interface AddPosRoundServiceProps {
    tenantId: string;
    tableId: string;
    userId: string;
    isWaiter: boolean;
    clientId?: string | undefined;
    items: PosRoundItemInput[];
}

// Rodada: vários itens de uma vez, já marcados como enviados para a cozinha.
// Tudo em uma transação: ou entram todos, ou nenhum.
class AddPosRoundService {
    async execute({ tenantId, tableId, userId, isWaiter, clientId, items }: AddPosRoundServiceProps) {

        await assertPosPlan(tenantId);

        // Item avulso tem preço digitado: o garçom não pode.
        if (isWaiter && items.some(item => item.type === "custom")) {
            throw new PosWaiterCustomItemError();
        }

        const waiter = isWaiter
            ? await prismaClient.user.findUnique({ where: { id: userId }, select: { name: true } })
            : null;

        // Preço e nome calculados aqui, a partir do cadastro (nunca do cliente).
        const normal = await buildPosItems(
            tenantId,
            items.filter((item): item is PosItemInput & { note?: string } => item.type !== "size")
        );
        const sized = await buildPosSizeItems(
            tenantId,
            items.filter((item): item is SizePosItemInput & { note?: string } => item.type === "size")
        );

        // Volta para a ordem em que os itens foram tocados.
        const noFlavors: { productId: string; productName: string }[] = [];
        const built = items.map(item => ({
            ...(item.type === "size" ? sized.shift()! : { ...normal.shift()!, flavors: noFlavors }),
            note: item.note?.trim() || null
        }));

        return prismaClient.$transaction(async (tx) => {
            const status = await lockPosOrder(tx, tenantId, tableId);

            if (status !== "aberta") {
                throw new PosTableNotOpenError();
            }

            // Reenvio da mesma rodada (falha de rede): devolve a que já existe.
            if (clientId) {
                const existing = await tx.orderItem.findFirst({
                    where: { orderId: tableId, roundClientId: clientId },
                    select: { roundNumber: true }
                });

                if (existing) {
                    return {
                        table: await loadPosTableDetail(tx, tenantId, tableId),
                        round: await loadPosRound(tx, tableId, existing.roundNumber!)
                    };
                }
            }

            const linesCount = await tx.orderItem.count({ where: { orderId: tableId } });

            if (linesCount + built.length > MAX_TABLE_ITEMS) {
                throw new PosTableItemLimitReachedError(MAX_TABLE_ITEMS);
            }

            const last = await tx.orderItem.aggregate({
                where: { orderId: tableId },
                _max: { roundNumber: true }
            });
            const number = (last._max.roundNumber ?? 0) + 1;
            const sentAt = new Date();

            for (const [index, item] of built.entries()) {
                const { extras, flavors, ...data } = item;

                await tx.orderItem.create({
                    data: {
                        ...data,
                        orderId: tableId,
                        roundNumber: number,
                        roundClientId: clientId ?? null,
                        // 1 ms a mais por item: guarda a ordem do toque para reimprimir.
                        sentAt: new Date(sentAt.getTime() + index),
                        sentByUserId: userId,
                        waiterName: waiter?.name ?? null,
                        // Rodada de garçom nasce aguardando o computador do caixa imprimir.
                        printRequestedAt: isWaiter ? sentAt : null,
                        extras: { create: extras },
                        flavors: { create: flavors }
                    }
                });
            }

            await recalculateTableTotals(tx, tableId);

            return {
                table: await loadPosTableDetail(tx, tenantId, tableId),
                round: await loadPosRound(tx, tableId, number)
            };
        });
    }
}

export { AddPosRoundService };
