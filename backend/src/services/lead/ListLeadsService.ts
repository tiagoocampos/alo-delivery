import prismaClient from "../../prisma/index.js";

interface ListLeadsServiceProps {
    page?: number | undefined;
    pageSize?: number | undefined;
}

class ListLeadsService {
    async execute({ page = 1, pageSize = 20 }: ListLeadsServiceProps) {
        const [total, items] = await Promise.all([
            prismaClient.lead.count(),
            prismaClient.lead.findMany({
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize
            })
        ]);

        return { items, page, pageSize, total };
    }
}

export { ListLeadsService };
