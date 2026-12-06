import prismaClient from "../../prisma/index.js";
import { getMonthRange } from "../../utils/dateRange.js";
import { findPosPayments, orderRevenueAmount, revenueOrdersWhere } from "../../utils/orderRevenue.js";

interface GetDashboardSummaryServiceProps {
    tenantId: string;
}

interface MonthSummary {
    totalRevenue: number;
    totalOrders: number;
}

class GetDashboardSummaryService {
    async execute({ tenantId }: GetDashboardSummaryServiceProps) {

        const now = new Date();
        const currentRange = getMonthRange(0, now);
        const previousRange = getMonthRange(1, now);

        const summarizeMonth = async (start: Date, end: Date): Promise<MonthSummary> => {
            const orders = await prismaClient.order.findMany({
                where: revenueOrdersWhere(tenantId, start, end),
                select: {
                    total: true,
                    _count: { select: { posPayments: true } }
                }
            });
            const payments = await findPosPayments(tenantId, start, end);

            return {
                totalRevenue:
                    orders.reduce((sum, order) => sum + orderRevenueAmount(order), 0) +
                    payments.reduce((sum, payment) => sum + payment.amount, 0),
                totalOrders: orders.length
            };
        };

        const [currentMonth, previousMonth] = await Promise.all([
            summarizeMonth(currentRange.start, currentRange.end),
            summarizeMonth(previousRange.start, previousRange.end)
        ]);

        return { currentMonth, previousMonth };
    }
}

export { GetDashboardSummaryService };
