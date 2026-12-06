import { PosRoundAlreadyClaimedError, PosRoundNotFoundError, PosTableNotOpenError } from "../../errors/pos/PosErrors.js";
import prismaClient from "../../prisma/index.js";
import { assertPosPlan } from "./assertPosPlan.js";
import { loadPosRound } from "./GetPosRoundService.js";
import { lockPosOrder } from "./posTableHelpers.js";

// Uma reserva vale este tempo. Se a aba fechar no meio da impressão, outra pega.
const CLAIM_TTL_MS = 60_000;

// Rodada pedida, ainda não impressa e sem reserva válida.
function pendingAndFree() {
    return {
        printRequestedAt: { not: null },
        printedAt: null,
        OR: [
            { printClaimId: null },
            { printClaimedAt: { lt: new Date(Date.now() - CLAIM_TTL_MS) } }
        ]
    };
}

interface RoundRef {
    tenantId: string;
    tableId: string;
    number: number;
}

class PosPrintService {
    // Rodadas aguardando impressão nas mesas abertas da loja, mais antigas primeiro.
    async list(tenantId: string) {
        await assertPosPlan(tenantId);

        const tables = await prismaClient.order.findMany({
            where: { tenantId, origin: "balcao", status: "aberta", items: { some: pendingAndFree() } },
            select: {
                id: true,
                tableLabel: true,
                items: {
                    where: pendingAndFree(),
                    select: { roundNumber: true, waiterName: true, printRequestedAt: true }
                }
            }
        });

        const rounds = tables.flatMap(table => {
            const byNumber = new Map(table.items.map(item => [item.roundNumber!, item]));

            return [...byNumber].map(([number, item]) => ({
                tableId: table.id,
                tableLabel: table.tableLabel,
                number,
                waiterName: item.waiterName,
                requestedAt: item.printRequestedAt!
            }));
        });

        return rounds.sort((a, b) => a.requestedAt.getTime() - b.requestedAt.getTime());
    }

    // Pedir (de novo) a impressão de uma rodada já lançada.
    async request({ tenantId, tableId, number }: RoundRef) {
        await assertPosPlan(tenantId);

        await prismaClient.$transaction(async (tx) => {
            if (await lockPosOrder(tx, tenantId, tableId) !== "aberta") {
                throw new PosTableNotOpenError();
            }

            const { count } = await tx.orderItem.updateMany({
                where: { orderId: tableId, roundNumber: number },
                data: { printRequestedAt: new Date(), printedAt: null, printClaimId: null, printClaimedAt: null }
            });

            if (count === 0) {
                throw new PosRoundNotFoundError();
            }
        });
    }

    // Reserva a impressão. Só um computador consegue: a mesa fica travada
    // durante a troca, então a segunda tentativa já encontra a rodada reservada.
    async claim({ tenantId, tableId, number, claimId }: RoundRef & { claimId: string }) {
        await assertPosPlan(tenantId);

        return prismaClient.$transaction(async (tx) => {
            if (await lockPosOrder(tx, tenantId, tableId) !== "aberta") {
                throw new PosTableNotOpenError();
            }

            const { count } = await tx.orderItem.updateMany({
                where: { orderId: tableId, roundNumber: number, ...pendingAndFree() },
                data: { printClaimId: claimId, printClaimedAt: new Date() }
            });

            if (count === 0) {
                throw new PosRoundAlreadyClaimedError();
            }

            const table = await tx.order.findUniqueOrThrow({ where: { id: tableId }, select: { tableLabel: true } });

            return { tableLabel: table.tableLabel, round: await loadPosRound(tx, tableId, number) };
        });
    }

    // Sem claimId: o lojista imprimiu pelo botão "Reimprimir".
    async printed({ tenantId, tableId, number, claimId }: RoundRef & { claimId?: string | undefined }) {
        await assertPosPlan(tenantId);

        await prismaClient.$transaction(async (tx) => {
            await lockPosOrder(tx, tenantId, tableId);

            await tx.orderItem.updateMany({
                where: {
                    orderId: tableId,
                    roundNumber: number,
                    printRequestedAt: { not: null },
                    printedAt: null,
                    ...(claimId ? { printClaimId: claimId } : {})
                },
                data: { printedAt: new Date(), printClaimId: null, printClaimedAt: null }
            });
        });
    }

    // A impressora falhou: devolve a rodada para a fila.
    async release({ tenantId, tableId, number, claimId }: RoundRef & { claimId: string }) {
        await assertPosPlan(tenantId);

        await prismaClient.$transaction(async (tx) => {
            await lockPosOrder(tx, tenantId, tableId);

            await tx.orderItem.updateMany({
                where: { orderId: tableId, roundNumber: number, printClaimId: claimId },
                data: { printClaimId: null, printClaimedAt: null }
            });
        });
    }
}

export { PosPrintService };
