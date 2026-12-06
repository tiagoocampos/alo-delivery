import prismaClient from "../../prisma/index.js";
import { assertPosPlan } from "./assertPosPlan.js";

interface ListPosMenuServiceProps {
    tenantId: string;
}

// Cardápio do salão para o lançamento rápido do garçom: produtos ativos
// vendidos no balcão, agrupados por categoria, com tamanhos e bordas.
class ListPosMenuService {
    async execute({ tenantId }: ListPosMenuServiceProps) {

        await assertPosPlan(tenantId);

        const categories = await prismaClient.category.findMany({
            where: { tenantId },
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: {
                id: true,
                name: true,
                sortOrder: true,
                sizes: { select: { id: true, name: true, price: true, maxFlavors: true } },
                crusts: { select: { id: true, name: true, priceDelta: true } },
                products: {
                    where: { tenantId, isActive: true, availability: { in: ["ambos", "balcao"] } },
                    orderBy: { name: "asc" },
                    select: {
                        id: true,
                        name: true,
                        description: true,
                        imageUrl: true,
                        basePrice: true,
                        isActive: true,
                        availability: true,
                        ingredients: true,
                        variants: { select: { id: true, name: true, priceDelta: true } },
                        extras: { select: { id: true, name: true, price: true } }
                    }
                }
            }
        });

        return categories.filter(category => category.products.length > 0);
    }
}

export { ListPosMenuService };
