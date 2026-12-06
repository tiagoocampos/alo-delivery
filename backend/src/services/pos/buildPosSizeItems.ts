import {
    InvalidCategoryCrustError,
    InvalidCategorySizeError,
    InvalidFlavorSelectionError
} from "../../errors/order/OrderErrors.js";
import prismaClient from "../../prisma/index.js";

export interface SizePosItemInput {
    type: "size";
    categorySizeId: string;
    flavorProductIds: string[];
    categoryCrustId?: string | undefined;
    quantity: number;
}

// Item "tamanho + sabores + borda" (pizza) lançado numa rodada de mesa. Mesma
// regra de preço do pedido online, com produtos vendáveis no balcão. O nome já
// vem completo (sabores e borda), então a conta e as telas não mudam.
export async function buildPosSizeItems(tenantId: string, items: SizePosItemInput[]) {
    if (items.length === 0) return [];

    const sizes = await prismaClient.categorySize.findMany({
        where: { id: { in: items.map(item => item.categorySizeId) }, category: { tenantId } },
        select: {
            id: true,
            name: true,
            price: true,
            maxFlavors: true,
            categoryId: true,
            category: { select: { name: true } }
        }
    });

    const flavorProducts = await prismaClient.product.findMany({
        where: {
            id: { in: items.flatMap(item => item.flavorProductIds) },
            tenantId,
            isActive: true,
            availability: { in: ["ambos", "balcao"] }
        },
        select: { id: true, name: true, categoryId: true }
    });

    const crusts = await prismaClient.categoryCrust.findMany({
        where: { id: { in: items.flatMap(item => item.categoryCrustId ? [item.categoryCrustId] : []) } },
        select: { id: true, name: true, priceDelta: true, categoryId: true }
    });

    return items.map(item => {
        const size = sizes.find(s => s.id === item.categorySizeId);

        if (!size) {
            throw new InvalidCategorySizeError();
        }

        if (item.flavorProductIds.length < 1 || item.flavorProductIds.length > size.maxFlavors) {
            throw new InvalidFlavorSelectionError(
                size.maxFlavors === 1
                    ? "Esse tamanho permite escolher 1 sabor"
                    : `Esse tamanho permite no máximo ${size.maxFlavors} sabores`
            );
        }

        const flavors = item.flavorProductIds.map(flavorProductId => {
            const flavor = flavorProducts.find(p => p.id === flavorProductId);

            if (!flavor || flavor.categoryId !== size.categoryId) {
                throw new InvalidFlavorSelectionError("Um dos sabores não está disponível. Revise o pedido.");
            }

            return { productId: flavor.id, productName: flavor.name };
        });

        const crust = item.categoryCrustId ? crusts.find(c => c.id === item.categoryCrustId) : undefined;

        if (item.categoryCrustId && (!crust || crust.categoryId !== size.categoryId)) {
            throw new InvalidCategoryCrustError();
        }

        const flavorNames = flavors.map(flavor => flavor.productName).join(", ");
        const crustName = crust ? ` - Borda ${crust.name}` : "";

        return {
            productId: null,
            variantId: null,
            categorySizeId: size.id,
            categoryCrustId: crust?.id ?? null,
            name: `${size.category.name} ${size.name} (${flavorNames})${crustName}`,
            quantity: item.quantity,
            unitPrice: size.price + (crust?.priceDelta ?? 0),
            flavors,
            extras: [] as { productExtraId: string; name: string; price: number }[]
        };
    });
}
