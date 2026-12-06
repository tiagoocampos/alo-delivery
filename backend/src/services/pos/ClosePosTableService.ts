import { PosTableEmptyError, PosTableHasOpenItemsError, PosTableNotOpenError } from "../../errors/pos/PosErrors.js";
import prismaClient from "../../prisma/index.js";
import { assertPosPlan } from "./assertPosPlan.js";
import { payOpenItems } from "./posPaymentHelpers.js";
import { loadPosTableDetail, lockPosOrder, recalculateTableTotals } from "./posTableHelpers.js";

type PosPaymentMethod = "dinheiro" | "pix" | "cartao_debito" | "cartao_credito";

interface ClosePosTableServiceProps {
    tenantId: string;
    tableId: string;
    // Só é preciso quando ainda há item em aberto ("pagar tudo e fechar").
    paymentMethod?: PosPaymentMethod | undefined;
}

// Fecha a conta: a mesa vira venda "entregue". Sem fidelidade, push ou
// máquina de estados. Só fecha com tudo pago: com forma de pagamento, o que
// estiver em aberto é pago nela agora; sem forma, item em aberto é erro.
class ClosePosTableService {
    async execute({ tenantId, tableId, paymentMethod }: ClosePosTableServiceProps) {

        await assertPosPlan(tenantId);

        return prismaClient.$transaction(async (tx) => {
            const status = await lockPosOrder(tx, tenantId, tableId);

            // Idempotente: reenvio/duplo clique em conta já fechada devolve a
            // venda como está, sem fechar de novo nem trocar a forma de pagamento.
            if (status === "entregue") {
                return loadPosTableDetail(tx, tenantId, tableId);
            }

            if (status !== "aberta") {
                throw new PosTableNotOpenError();
            }

            const itemsCount = await tx.orderItem.count({ where: { orderId: tableId } });

            if (itemsCount === 0) {
                throw new PosTableEmptyError();
            }

            // Total vem sempre dos itens, nunca do cliente.
            await recalculateTableTotals(tx, tableId);

            const openCount = await tx.orderItem.count({ where: { orderId: tableId, paymentId: null } });

            if (openCount > 0) {
                if (!paymentMethod) {
                    throw new PosTableHasOpenItemsError();
                }

                await payOpenItems(tx, tenantId, tableId, paymentMethod);
            }

            // A venda guarda a forma do último pagamento; o detalhe por forma
            // fica nos pagamentos.
            const lastPayment = await tx.posPayment.findFirst({
                where: { orderId: tableId },
                orderBy: { paidAt: "desc" },
                select: { paymentMethod: true }
            });

            await tx.order.update({
                where: { id: tableId },
                data: {
                    status: "entregue",
                    paymentMethod: lastPayment!.paymentMethod,
                    closedAt: new Date()
                }
            });

            return loadPosTableDetail(tx, tenantId, tableId);
        });
    }
}

export { ClosePosTableService };
