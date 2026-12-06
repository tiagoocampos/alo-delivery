import type { Prisma } from "../generated/prisma/client.js";
import prismaClient from "../prisma/index.js";

// Filtro único do que conta como pedido "de faturamento" num intervalo de datas.
// - online: dia pelo createdAt, qualquer status menos cancelado.
// - balcão: dia pelo closedAt (mesa aberta às 23h e fechada às 00h30 conta no
//   dia do fechamento); só conta fechada ("entregue"). Mesa "aberta" não é
//   pedido fechado, e cancelada nunca entra.
export function revenueOrdersWhere(tenantId: string, start: Date, end: Date): Prisma.OrderWhereInput {
    return {
        tenantId,
        OR: [
            {
                origin: "online",
                status: { not: "cancelado" },
                createdAt: { gte: start, lte: end }
            },
            {
                origin: "balcao",
                status: "entregue",
                closedAt: { gte: start, lte: end }
            }
        ]
    };
}

// Dia (instante) em que o pedido entrou no faturamento.
export function revenueDate(order: { origin: "online" | "balcao"; createdAt: Date; closedAt: Date | null }): Date {
    return order.origin === "balcao" ? (order.closedAt ?? order.createdAt) : order.createdAt;
}

// Pagamentos de mesa feitos no intervalo: contam no dia em que foram pagos,
// mesmo com a mesa ainda aberta. Mesa cancelada não entra.
export function findPosPayments(tenantId: string, start: Date, end: Date) {
    return prismaClient.posPayment.findMany({
        where: {
            tenantId,
            paidAt: { gte: start, lte: end },
            order: { status: { in: ["aberta", "entregue"] } }
        },
        select: { orderId: true, paymentMethod: true, amount: true, paidAt: true }
    });
}

// REGRA PARA NÃO CONTAR EM DOBRO: pedido que tem pagamentos gravados entra no
// faturamento SÓ pelos pagamentos; o total dele não é somado de novo.
// Pedidos sem pagamentos (delivery, venda rápida, mesas antigas) entram pelo total.
export function orderRevenueAmount(order: { total: number; _count: { posPayments: number } }): number {
    return order._count.posPayments > 0 ? 0 : order.total;
}
