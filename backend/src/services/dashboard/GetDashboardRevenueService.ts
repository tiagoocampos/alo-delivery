import prismaClient from "../../prisma/index.js";
import { formatDateOnly, getDayRange, shiftDateKey } from "../../utils/dateRange.js";
import { findPosPayments, orderRevenueAmount, revenueDate, revenueOrdersWhere } from "../../utils/orderRevenue.js";

interface GetDashboardRevenueServiceProps {
    tenantId: string;
    days?: number | undefined;
}

class GetDashboardRevenueService {
    async execute({ tenantId, days }: GetDashboardRevenueServiceProps) {

        const numDays = days ?? 30;
        const todayKey = formatDateOnly(new Date());
        const startKey = shiftDateKey(todayKey, -(numDays - 1));
        const { end: rangeEnd } = getDayRange(todayKey);
        const { start: rangeStart } = getDayRange(startKey);

        const orders = await prismaClient.order.findMany({
            where: revenueOrdersWhere(tenantId, rangeStart, rangeEnd),
            select: {
                origin: true,
                createdAt: true,
                closedAt: true,
                total: true,
                _count: { select: { posPayments: true } }
            }
        });
        const payments = await findPosPayments(tenantId, rangeStart, rangeEnd);

        const byDate = new Map<string, { totalRevenue: number; totalOrders: number }>();
        const add = (date: Date, revenue: number, orderCount: number) => {
            const key = formatDateOnly(date);
            const entry = byDate.get(key) ?? { totalRevenue: 0, totalOrders: 0 };
            entry.totalRevenue += revenue;
            entry.totalOrders += orderCount;
            byDate.set(key, entry);
        };

        for (const order of orders) {
            add(revenueDate(order), orderRevenueAmount(order), 1);
        }
        for (const payment of payments) {
            add(payment.paidAt, payment.amount, 0);
        }

        const result: { date: string; totalRevenue: number; totalOrders: number }[] = [];
        for (let i = 0; i < numDays; i++) {
            const key = shiftDateKey(startKey, i);
            const entry = byDate.get(key) ?? { totalRevenue: 0, totalOrders: 0 };
            result.push({ date: key, totalRevenue: entry.totalRevenue, totalOrders: entry.totalOrders });
        }

        return result;
    }
}

export { GetDashboardRevenueService };
