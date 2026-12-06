import prismaClient from "../../prisma/index.js";
import { formatDateOnly, getDayRange } from "../../utils/dateRange.js";
import { findPosPayments } from "../../utils/orderRevenue.js";
import { posSaleSelect } from "./posSaleSelect.js";

interface ListPosSalesServiceProps {
    tenantId: string;
    date?: string | undefined;
}

const PAYMENT_METHODS = ["dinheiro", "pix", "cartao_debito", "cartao_credito"] as const;

class ListPosSalesService {
    async execute({ tenantId, date }: ListPosSalesServiceProps) {

        const { start, end } = getDayRange(date);

        // Só contas já encerradas (fechadas ou canceladas); mesa "aberta" não
        // entra. O dia é o do fechamento (closedAt), não o da abertura.
        const sales = await prismaClient.order.findMany({
            where: {
                tenantId,
                origin: "balcao",
                status: { in: ["entregue", "cancelado"] },
                closedAt: { gte: start, lte: end }
            },
            orderBy: {
                closedAt: "desc"
            },
            select: posSaleSelect
        });

        // Canceladas aparecem na lista (marcadas), mas ficam fora do resumo.
        const validSales = sales.filter(sale => sale.status !== "cancelado");

        // O resumo é o dinheiro recebido no dia: pagamentos de mesa pela data do
        // pagamento (inclusive de mesa ainda aberta) e, pelo total, as vendas sem
        // pagamento gravado (venda rápida e mesas antigas). Nunca os dois.
        const payments = await findPosPayments(tenantId, start, end);
        const wholeSales = validSales.filter(sale => sale.posPayments.length === 0);

        const byPaymentMethod = PAYMENT_METHODS.map(paymentMethod => {
            const salesOfMethod = wholeSales.filter(sale => sale.paymentMethod === paymentMethod);
            const paymentsOfMethod = payments.filter(payment => payment.paymentMethod === paymentMethod);

            return {
                paymentMethod,
                // Contas diferentes que receberam nessa forma.
                count: salesOfMethod.length + new Set(paymentsOfMethod.map(payment => payment.orderId)).size,
                total:
                    salesOfMethod.reduce((sum, sale) => sum + sale.total, 0) +
                    paymentsOfMethod.reduce((sum, payment) => sum + payment.amount, 0)
            };
        });

        const closedIds = new Set(sales.map(sale => sale.id));
        const openTablesReceived = payments
            .filter(payment => !closedIds.has(payment.orderId))
            .reduce((sum, payment) => sum + payment.amount, 0);

        return {
            date: date ?? formatDateOnly(new Date()),
            sales,
            summary: {
                totalSales: validSales.length,
                totalRevenue: byPaymentMethod.reduce((sum, entry) => sum + entry.total, 0),
                openTablesReceived,
                byPaymentMethod
            }
        };
    }
}

export { ListPosSalesService };
