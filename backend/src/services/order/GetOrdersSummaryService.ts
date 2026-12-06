import prismaClient from "../../prisma/index.js";
import { getDayRange } from "../../utils/dateRange.js";
import { findPosPayments, orderRevenueAmount } from "../../utils/orderRevenue.js";

interface GetOrdersSummaryServiceProps {
    tenantId: string;
    date?: string | undefined;
}

class GetOrdersSummaryService {
    async execute({ tenantId, date }: GetOrdersSummaryServiceProps) {

        const { start, end } = getDayRange(date);

        const orders = await prismaClient.order.findMany({
            // Online: dia pelo createdAt. Balcão: dia pelo closedAt, e só contas já
            // fechadas ou canceladas (mesa "aberta" não é faturamento nem pedido).
            where: {
                tenantId,
                OR: [
                    { origin: "online", createdAt: { gte: start, lte: end } },
                    {
                        origin: "balcao",
                        status: { in: ["entregue", "cancelado"] },
                        closedAt: { gte: start, lte: end }
                    }
                ]
            },
            select: {
                status: true,
                total: true,
                origin: true,
                _count: { select: { posPayments: true } }
            }
        });
        const payments = await findPosPayments(tenantId, start, end);

        const totalOrdersIncludingCancelled = orders.length;
        const validOrders = orders.filter(order => order.status !== "cancelado");
        const totalOrders = validOrders.length;
        const onlineRevenue = validOrders
            .filter(order => order.origin === "online")
            .reduce((sum, order) => sum + order.total, 0);
        // Balcão: vendas sem pagamento gravado pelo total, mesas pelos pagamentos do dia.
        const balcaoRevenue =
            validOrders
                .filter(order => order.origin === "balcao")
                .reduce((sum, order) => sum + orderRevenueAmount(order), 0) +
            payments.reduce((sum, payment) => sum + payment.amount, 0);
        const totalRevenue = onlineRevenue + balcaoRevenue;
        // Ticket médio continua sendo o valor médio dos pedidos fechados.
        const averageTicket = totalOrders > 0
            ? Math.round(validOrders.reduce((sum, order) => sum + order.total, 0) / totalOrders)
            : 0;

        return {
            totalOrders,
            totalRevenue,
            averageTicket,
            totalOrdersIncludingCancelled,
            onlineRevenue,
            balcaoRevenue
        };
    }
}

export { GetOrdersSummaryService };
