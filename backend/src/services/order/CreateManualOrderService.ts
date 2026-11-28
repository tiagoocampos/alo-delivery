import {
    ChangeForTooLowError,
    InvalidCategoryCrustError,
    InvalidCategorySizeError,
    InvalidFlavorSelectionError,
    InvalidProductExtraError,
    ManualOrderPlanRequiredError,
    ProductUnavailableError
} from "../../errors/order/OrderErrors.js";
import { ProductVariantNotFoundError } from "../../errors/product/ProductErrors.js";
import { TenantNotFoundError } from "../../errors/tenant/TenantErrors.js";
import prismaClient from "../../prisma/index.js";
import { getEffectivePlan } from "../../utils/subscriptionPlan.js";

interface NormalOrderItemInput {
    productId: string;
    variantId?: string | undefined;
    extraIds?: string[] | undefined;
    quantity: number;
    note?: string | undefined;
}

interface SizeOrderItemInput {
    categorySizeId: string;
    flavorProductIds: string[];
    categoryCrustId?: string | undefined;
    quantity: number;
    note?: string | undefined;
}

type ManualOrderItemInput = NormalOrderItemInput | SizeOrderItemInput;

type ManualPaymentMethod = "dinheiro" | "pix" | "cartao_debito" | "cartao_credito";

interface CreateManualOrderServiceProps {
    tenantId: string;
    clientId?: string | undefined;
    deliveryType: "delivery" | "pickup";
    customerName: string;
    customerPhone: string; // já normalizado (só dígitos)
    address?: string | undefined;
    paymentMethod: ManualPaymentMethod;
    changeFor?: number | undefined;
    note?: string | undefined;
    deliveryFee?: number | undefined;
    items: ManualOrderItemInput[];
}

// Mesmo formato que GET /orders devolve: o painel coloca o pedido direto na lista.
const manualOrderSelect = {
    id: true,
    customerName: true,
    customerPhone: true,
    address: true,
    origin: true,
    status: true,
    subtotal: true,
    deliveryFee: true,
    total: true,
    paymentMethod: true,
    deliveryType: true,
    changeFor: true,
    note: true,
    source: true,
    cancelReason: true,
    canceledBy: true,
    createdAt: true,
    updatedAt: true,
    items: {
        select: {
            id: true,
            name: true,
            quantity: true,
            unitPrice: true,
            note: true,
            product: { select: { id: true, name: true } },
            variant: { select: { id: true, name: true } },
            categorySize: { select: { id: true, name: true, category: { select: { name: true } } } },
            categoryCrust: { select: { id: true, name: true } },
            flavors: { select: { id: true, productId: true, productName: true } },
            extras: { select: { id: true, productExtraId: true, name: true, price: true } }
        }
    }
} as const;

// Pedido de Entrega ou Retirada lançado pelo lojista no painel.
// O cálculo de preço é uma cópia do CreateOrderService (storefront), sem mexer nele.
// Diferenças em relação ao storefront:
// - vale com a loja fechada e não exige login do cliente;
// - sem pedido mínimo (quem decide é o lojista) e sem push;
// - vincula ao cadastro do cliente se já existir um com o mesmo telefone;
// - pode ser retirada (sem endereço e sem taxa) e guarda troco e observação geral.
class CreateManualOrderService {
    async execute({
        tenantId,
        clientId,
        deliveryType,
        customerName,
        customerPhone,
        address,
        paymentMethod,
        changeFor,
        note,
        deliveryFee: deliveryFeeOverride,
        items
    }: CreateManualOrderServiceProps) {

        // Mesma regra do PDV: recurso do plano completo.
        const subscription = await prismaClient.subscription.findUnique({
            where: { tenantId },
            select: { status: true, monthlyPrice: true, startedAt: true }
        });
        if (getEffectivePlan(subscription) === "basico") {
            throw new ManualOrderPlanRequiredError();
        }

        // Reenvio do mesmo pedido (duplo clique, falha de rede): devolve o que já existe.
        if (clientId) {
            const existing = await this.findByClientId(tenantId, clientId);
            if (existing) return existing;
        }

        const tenant = await prismaClient.tenant.findUnique({
            where: { id: tenantId },
            select: { id: true, deliveryFee: true }
        });
        if (!tenant) {
            throw new TenantNotFoundError();
        }

        const normalItems = items.filter((item): item is NormalOrderItemInput => "productId" in item);
        const sizeItems = items.filter((item): item is SizeOrderItemInput => "categorySizeId" in item);

        // O preço nunca vem do painel: buscamos tudo que os itens referenciam e recalculamos.
        const normalProductIds = [...new Set(normalItems.map(item => item.productId))];
        const categorySizeIds = [...new Set(sizeItems.map(item => item.categorySizeId))];
        const flavorProductIds = [...new Set(sizeItems.flatMap(item => item.flavorProductIds))];
        const categoryCrustIds = [...new Set(sizeItems.flatMap(item => item.categoryCrustId ? [item.categoryCrustId] : []))];

        const products = await prismaClient.product.findMany({
            where: {
                id: { in: normalProductIds },
                tenantId,
                isActive: true,
                availability: { in: ["ambos", "delivery"] }
            },
            select: {
                id: true,
                name: true,
                basePrice: true,
                variants: { select: { id: true, priceDelta: true } },
                extras: { select: { id: true, name: true, price: true } }
            }
        });

        const categorySizes = await prismaClient.categorySize.findMany({
            where: { id: { in: categorySizeIds } },
            select: {
                id: true,
                price: true,
                maxFlavors: true,
                categoryId: true,
                category: { select: { tenantId: true } }
            }
        });

        const flavorProducts = await prismaClient.product.findMany({
            where: {
                id: { in: flavorProductIds },
                tenantId,
                isActive: true,
                availability: { in: ["ambos", "delivery"] }
            },
            select: { id: true, name: true, categoryId: true }
        });

        const categoryCrusts = await prismaClient.categoryCrust.findMany({
            where: { id: { in: categoryCrustIds } },
            select: { id: true, priceDelta: true, categoryId: true }
        });

        const productsById = new Map(products.map(product => [product.id, product]));
        const categorySizesById = new Map(categorySizes.map(size => [size.id, size]));
        const flavorProductsById = new Map(flavorProducts.map(product => [product.id, product]));
        const categoryCrustsById = new Map(categoryCrusts.map(crust => [crust.id, crust]));

        let subtotal = 0;

        const orderItemsData = items.map(item => {
            if ("productId" in item) {
                const product = productsById.get(item.productId);

                // Sabor (sem preço próprio) não pode ser pedido como item normal.
                if (!product || product.basePrice === null) {
                    throw new ProductUnavailableError(item.productId, "Um dos itens não está disponível. Revise o pedido.");
                }

                let priceDelta = 0;
                if (item.variantId) {
                    const variant = product.variants.find(v => v.id === item.variantId);
                    if (!variant) {
                        throw new ProductVariantNotFoundError();
                    }
                    priceDelta = variant.priceDelta;
                }

                const extras = (item.extraIds ?? []).map(extraId => {
                    const extra = product.extras.find(e => e.id === extraId);
                    if (!extra) {
                        throw new InvalidProductExtraError();
                    }
                    return { productExtraId: extra.id, name: extra.name, price: extra.price };
                });
                const extrasTotal = extras.reduce((sum, extra) => sum + extra.price, 0);

                const unitPrice = product.basePrice + priceDelta + extrasTotal;
                subtotal += unitPrice * item.quantity;

                return {
                    productId: product.id,
                    variantId: item.variantId ?? null,
                    categorySizeId: null,
                    categoryCrustId: null,
                    quantity: item.quantity,
                    unitPrice,
                    note: item.note ?? null,
                    extras: { create: extras }
                };
            }

            const categorySize = categorySizesById.get(item.categorySizeId);

            if (!categorySize || categorySize.category.tenantId !== tenantId) {
                throw new InvalidCategorySizeError();
            }

            if (item.flavorProductIds.length < 1 || item.flavorProductIds.length > categorySize.maxFlavors) {
                throw new InvalidFlavorSelectionError(
                    categorySize.maxFlavors === 1
                        ? "Esse tamanho permite escolher 1 sabor"
                        : `Esse tamanho permite no máximo ${categorySize.maxFlavors} sabores`
                );
            }

            const flavors = item.flavorProductIds.map(flavorProductId => {
                const flavor = flavorProductsById.get(flavorProductId);
                if (!flavor || flavor.categoryId !== categorySize.categoryId) {
                    throw new InvalidFlavorSelectionError("Um dos sabores não está disponível. Revise o pedido.");
                }
                return { productId: flavor.id, productName: flavor.name };
            });

            let crust: { id: string; priceDelta: number } | undefined;
            if (item.categoryCrustId) {
                const found = categoryCrustsById.get(item.categoryCrustId);
                if (!found || found.categoryId !== categorySize.categoryId) {
                    throw new InvalidCategoryCrustError();
                }
                crust = found;
            }

            const unitPrice = categorySize.price + (crust?.priceDelta ?? 0);
            subtotal += unitPrice * item.quantity;

            return {
                productId: null,
                variantId: null,
                categorySizeId: categorySize.id,
                categoryCrustId: crust?.id ?? null,
                quantity: item.quantity,
                unitPrice,
                note: item.note ?? null,
                flavors: { create: flavors }
            };
        });

        // Retirada não tem taxa. Na entrega, vale a taxa ajustada pelo lojista ou a da loja.
        const deliveryFee = deliveryType === "pickup" ? 0 : (deliveryFeeOverride ?? tenant.deliveryFee);
        const total = subtotal + deliveryFee;

        // Troco só faz sentido em dinheiro, e para um valor que cubra o total.
        const changeForValue = paymentMethod === "dinheiro" ? (changeFor ?? null) : null;
        if (changeForValue !== null && changeForValue < total) {
            throw new ChangeForTooLowError(total);
        }

        // Cliente já cadastrado com esse telefone: o pedido aparece no histórico dele.
        // Se não existir, não criamos conta: nome e telefone ficam só no pedido.
        const customer = await prismaClient.customer.findUnique({
            where: { tenantId_phone: { tenantId, phone: customerPhone } },
            select: { id: true }
        });

        try {
            return await prismaClient.order.create({
                data: {
                    tenantId,
                    customerId: customer?.id ?? null,
                    customerName,
                    customerPhone,
                    address: deliveryType === "delivery" ? (address ?? null) : null,
                    // "online" para entrar no fluxo normal da tela Pedidos (status, fidelidade).
                    origin: "online",
                    deliveryType,
                    paymentMethod,
                    changeFor: changeForValue,
                    note: note || null,
                    source: "painel",
                    clientId: clientId ?? null,
                    subtotal,
                    deliveryFee,
                    total,
                    items: { create: orderItemsData }
                },
                select: manualOrderSelect
            });
        } catch (error) {
            // Dois envios com o mesmo clientId em paralelo: o segundo bate no
            // unique (tenantId, clientId) e devolve o pedido do primeiro (igual ao PDV).
            if (clientId && (error as { code?: string }).code === "P2002") {
                const existing = await this.findByClientId(tenantId, clientId);
                if (existing) return existing;
            }
            throw error;
        }
    }

    private findByClientId(tenantId: string, clientId: string) {
        return prismaClient.order.findFirst({
            where: { tenantId, clientId, source: "painel" },
            select: manualOrderSelect
        });
    }
}

export { CreateManualOrderService };
