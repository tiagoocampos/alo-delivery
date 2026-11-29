// Cria/atualiza as lojas de DEMONSTRAÇÃO exibidas no iframe da landing.
// Idempotente: pode rodar várias vezes sem duplicar nada. Rodar com:
//   npm run seed:demo
//
// Regras:
// - Só mexe em tenants com isDemo = true. Se o slug já existir numa loja REAL
//   (isDemo = false), o script para sem tocar em nada.
// - Dados fictícios (nome, telefone, endereço, Instagram). Nenhum cliente real.
// - Dono das lojas: e-mail fictício (.invalid) com senha aleatória longa gerada
//   na hora, que não é impressa nem salva em lugar nenhum (ninguém loga nelas).
// - Sem Subscription: getEffectivePlan(null) = "completo" permanente, e a loja
//   não entra nas contas de receita do admin.
// - Horário 00:00–23:59 todos os dias, para a demo quase nunca aparecer "Fechado".
//
// Créditos das imagens (Unsplash License, uso livre — https://unsplash.com/license),
// usadas por link direto (images.unsplash.com/photo-<id>):
//   hambúrgueres: photo-1568901346375-23c9450c58cd, photo-1571091718767-18b5b1457add,
//     photo-1553979459-d2229ba7433b, photo-1572802419224-296b0aeee0d9,
//     photo-1586190848861-99aa4a171e90, photo-1594212699903-ec8a3eca50f5, photo-1561758033-d89a9ad46330 (banner)
//   batatas: photo-1573080496219-bb080dd4f877, photo-1630384060421-cb20d0e0649d
//   pizzas: photo-1513104890138-7c749659a591, photo-1565299624946-b28f40a0ae38,
//     photo-1574071318508-1cdbab80d002 (banner), photo-1604382354936-07c5d9983bd3,
//     photo-1628840042765-356cda07504e
//   bebidas: photo-1600271886742-f049cd451bba,
//     photo-1608270586620-248524c67de9, photo-1534353473418-4cfa6c56fd38
import crypto from "crypto";
import bcrypt from "bcrypt";
import prismaClient from "../prisma/index.js";
import type { ProductBadge } from "../generated/prisma/enums.js";

const img = (id: string, w = 800, h = 600) =>
    `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=75&auto=format`;

const ALWAYS_OPEN = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
    dayOfWeek,
    isClosed: false,
    opensAt: "00:00",
    closesAt: "23:59"
}));

interface DemoProduct {
    name: string;
    description: string;
    price: number | null; // centavos; null = sabor de categoria com tamanhos
    image?: string;
    badge?: ProductBadge;
    ingredients?: string[];
    extras?: { name: string; price: number }[];
    variants?: { name: string; priceDelta: number }[];
}

interface DemoCategory {
    name: string;
    sizes?: { name: string; price: number; maxFlavors: number }[];
    crusts?: { name: string; priceDelta: number }[];
    products: DemoProduct[];
}

interface DemoStore {
    slug: string;
    name: string;
    ownerEmail: string;
    tenant: {
        phone: string;
        address: string;
        instagramUrl: string;
        description: string;
        deliveryFee: number;
        minimumOrderValue: number;
        pixKey: string;
        bannerUrl: string | null;
    };
    categories: DemoCategory[];
}

const BURGER_EXTRAS = [
    { name: "Bacon extra", price: 500 },
    { name: "Cheddar extra", price: 400 },
    { name: "Ovo", price: 300 }
];

const STORES: DemoStore[] = [
    {
        slug: "demo-hamburgueria",
        name: "Alô Burger",
        ownerEmail: "demo-hamburgueria@alodelivery.invalid",
        tenant: {
            phone: "11900000001",
            address: "Rua das Brasas, 100 - Centro, Cidade Exemplo - SP",
            instagramUrl: "https://instagram.com/aloburger.demo",
            description: "Hambúrgueres artesanais na brasa, batatas crocantes e bebidas geladas. Loja de demonstração do Alô Delivery.",
            deliveryFee: 600,
            minimumOrderValue: 2000,
            pixKey: "pix.demo@alodelivery.invalid",
            bannerUrl: img("1561758033-d89a9ad46330", 1600, 800)
        },
        categories: [
            {
                name: "Hambúrgueres",
                products: [
                    {
                        name: "Alô Clássico",
                        description: "O nosso de sempre: blend da casa na brasa com queijo derretido.",
                        price: 2900,
                        image: img("1568901346375-23c9450c58cd"),
                        badge: "mais_pedido",
                        ingredients: ["Pão brioche", "Hambúrguer 150 g", "Queijo prato", "Alface", "Tomate", "Molho da casa"],
                        extras: BURGER_EXTRAS,
                        variants: [
                            { name: "Ao ponto", priceDelta: 0 },
                            { name: "Bem passado", priceDelta: 0 }
                        ]
                    },
                    {
                        name: "Alô Salada",
                        description: "Leve e fresquinho, com bastante salada.",
                        price: 2700,
                        image: img("1571091718767-18b5b1457add"),
                        ingredients: ["Pão com gergelim", "Hambúrguer 150 g", "Queijo", "Alface", "Tomate", "Cebola roxa", "Maionese"],
                        extras: BURGER_EXTRAS
                    },
                    {
                        name: "Bacon Duplo",
                        description: "Dois hambúrgueres, muito bacon e cheddar cremoso.",
                        price: 3800,
                        image: img("1553979459-d2229ba7433b"),
                        ingredients: ["Pão brioche", "2 hambúrgueres", "Bacon", "Cheddar", "Cebola caramelizada", "Barbecue"],
                        extras: BURGER_EXTRAS
                    },
                    {
                        name: "Cheddar Melt",
                        description: "Cheddar derretido em dobro sobre o blend da casa.",
                        price: 3400,
                        image: img("1572802419224-296b0aeee0d9"),
                        badge: "promocao",
                        ingredients: ["Pão australiano", "Hambúrguer 150 g", "Cheddar", "Cebola crispy", "Picles"],
                        extras: BURGER_EXTRAS
                    },
                    {
                        name: "Alô Especial",
                        description: "O mais completo da casa.",
                        price: 3900,
                        image: img("1586190848861-99aa4a171e90"),
                        badge: "novo",
                        ingredients: ["Pão brioche", "Hambúrguer 180 g", "Queijo prato", "Bacon", "Ovo", "Alface", "Tomate", "Molho especial"],
                        extras: BURGER_EXTRAS
                    },
                    {
                        name: "Combo Alô",
                        description: "Alô Clássico + batata frita média.",
                        price: 3900,
                        image: img("1594212699903-ec8a3eca50f5"),
                        ingredients: ["Alô Clássico", "Batata frita média"]
                    }
                ]
            },
            {
                name: "Porções",
                products: [
                    {
                        name: "Batata Frita",
                        description: "Sequinha e crocante, com sal na medida.",
                        price: 1800,
                        image: img("1630384060421-cb20d0e0649d"),
                        variants: [
                            { name: "Média", priceDelta: 0 },
                            { name: "Grande", priceDelta: 800 }
                        ],
                        extras: [{ name: "Cheddar e bacon", price: 700 }]
                    },
                    {
                        name: "Batata com Parmesão",
                        description: "Batata frita com parmesão ralado e salsinha.",
                        price: 2400,
                        image: img("1573080496219-bb080dd4f877")
                    }
                ]
            },
            {
                name: "Bebidas",
                products: [
                    { name: "Suco de Laranja", description: "Natural, 500 ml.", price: 1000, image: img("1600271886742-f049cd451bba") },
                    { name: "Refrigerante Lata", description: "350 ml, sabores variados.", price: 600 }
                ]
            }
        ]
    },
    {
        slug: "demo-pizzaria",
        name: "Alô Pizza",
        ownerEmail: "demo-pizzaria@alodelivery.invalid",
        tenant: {
            phone: "11900000002",
            address: "Avenida do Forno, 250 - Jardim Exemplo, Cidade Exemplo - SP",
            instagramUrl: "https://instagram.com/alopizza.demo",
            description: "Pizzas de massa fina assadas no forno a lenha. Loja de demonstração do Alô Delivery.",
            deliveryFee: 800,
            minimumOrderValue: 3000,
            pixKey: "pix.pizza.demo@alodelivery.invalid",
            bannerUrl: img("1574071318508-1cdbab80d002", 1600, 800)
        },
        categories: [
            {
                name: "Pizzas",
                sizes: [
                    { name: "Broto (4 fatias)", price: 3500, maxFlavors: 1 },
                    { name: "Média (6 fatias)", price: 5200, maxFlavors: 2 },
                    { name: "Grande (8 fatias)", price: 6800, maxFlavors: 3 }
                ],
                crusts: [
                    { name: "Sem borda", priceDelta: 0 },
                    { name: "Borda de catupiry", priceDelta: 1000 },
                    { name: "Borda de cheddar", priceDelta: 1000 },
                    { name: "Borda de chocolate", priceDelta: 1200 }
                ],
                products: [
                    { name: "Margherita", description: "Molho de tomate, muçarela, tomate e manjericão.", price: null, image: img("1574071318508-1cdbab80d002") },
                    { name: "Calabresa", description: "Molho de tomate, muçarela, calabresa e cebola.", price: null, image: img("1628840042765-356cda07504e") },
                    { name: "Quatro Queijos", description: "Muçarela, provolone, parmesão e catupiry.", price: null, image: img("1513104890138-7c749659a591") },
                    { name: "Frango com Catupiry", description: "Frango desfiado temperado com catupiry.", price: null, image: img("1565299624946-b28f40a0ae38") },
                    { name: "Portuguesa", description: "Presunto, ovo, cebola, ervilha e azeitona.", price: null, image: img("1604382354936-07c5d9983bd3") },
                    { name: "Chocolate", description: "Chocolate ao leite com granulado.", price: null }
                ]
            },
            {
                name: "Bebidas",
                products: [
                    { name: "Suco de Laranja", description: "Natural, 500 ml.", price: 1000, image: img("1600271886742-f049cd451bba") },
                    { name: "Suco de Maracujá", description: "Natural, 500 ml.", price: 1000, image: img("1534353473418-4cfa6c56fd38") },
                    { name: "Chopp", description: "Pilsen, 500 ml.", price: 1400, image: img("1608270586620-248524c67de9") },
                    { name: "Refrigerante 2 litros", description: "Sabores variados.", price: 1400 }
                ]
            }
        ]
    }
];

async function upsertStore(store: DemoStore) {
    const existing = await prismaClient.tenant.findUnique({
        where: { slug: store.slug },
        select: { id: true, isDemo: true }
    });

    // Nunca toca em loja real.
    if (existing && !existing.isDemo) {
        throw new Error(`O slug "${store.slug}" pertence a uma loja real (isDemo = false). Nada foi alterado.`);
    }

    const data = {
        name: store.name,
        isDemo: true,
        isActive: true,
        businessHours: ALWAYS_OPEN,
        logoUrl: null,
        ...store.tenant
    };

    const tenant = existing
        ? await prismaClient.tenant.update({ where: { id: existing.id }, data, select: { id: true } })
        : await prismaClient.tenant.create({ data: { slug: store.slug, ...data }, select: { id: true } });

    // Dono fictício, sem login possível na prática (senha aleatória descartada).
    const owner = await prismaClient.user.findUnique({ where: { email: store.ownerEmail }, select: { id: true, tenantId: true } });
    if (!owner) {
        const passwordHash = await bcrypt.hash(crypto.randomBytes(48).toString("base64url"), 10);
        await prismaClient.user.create({
            data: { tenantId: tenant.id, name: `${store.name} (demo)`, email: store.ownerEmail, passwordHash, role: "store_owner" }
        });
    } else if (owner.tenantId !== tenant.id) {
        throw new Error(`O e-mail ${store.ownerEmail} já pertence a outra loja. Nada mais foi alterado.`);
    }

    let productCount = 0;

    for (const [index, category] of store.categories.entries()) {
        const found = await prismaClient.category.findFirst({ where: { tenantId: tenant.id, name: category.name }, select: { id: true } });
        const categoryId = found
            ? (await prismaClient.category.update({ where: { id: found.id }, data: { sortOrder: index, isActive: true }, select: { id: true } })).id
            : (await prismaClient.category.create({ data: { tenantId: tenant.id, name: category.name, sortOrder: index }, select: { id: true } })).id;

        // Tamanhos e bordas: recria do zero (loja demo nunca tem pedido apontando para eles).
        if (category.sizes) {
            await prismaClient.categorySize.deleteMany({ where: { categoryId } });
            await prismaClient.categorySize.createMany({ data: category.sizes.map((size) => ({ categoryId, ...size })) });
        }
        if (category.crusts) {
            await prismaClient.categoryCrust.deleteMany({ where: { categoryId } });
            await prismaClient.categoryCrust.createMany({ data: category.crusts.map((crust) => ({ categoryId, ...crust })) });
        }

        for (const product of category.products) {
            const productData = {
                description: product.description,
                basePrice: product.price,
                imageUrl: product.image ?? null,
                badge: product.badge ?? null,
                ingredients: product.ingredients ?? [],
                isActive: true,
                availability: "ambos" as const
            };

            const foundProduct = await prismaClient.product.findFirst({
                where: { tenantId: tenant.id, categoryId, name: product.name },
                select: { id: true }
            });
            const productId = foundProduct
                ? (await prismaClient.product.update({ where: { id: foundProduct.id }, data: productData, select: { id: true } })).id
                : (await prismaClient.product.create({ data: { tenantId: tenant.id, categoryId, name: product.name, ...productData }, select: { id: true } })).id;

            await prismaClient.productExtra.deleteMany({ where: { productId } });
            await prismaClient.productVariant.deleteMany({ where: { productId } });
            if (product.extras?.length) {
                await prismaClient.productExtra.createMany({ data: product.extras.map((extra) => ({ productId, ...extra })) });
            }
            if (product.variants?.length) {
                await prismaClient.productVariant.createMany({ data: product.variants.map((variant) => ({ productId, ...variant })) });
            }
            productCount++;
        }
    }

    return { slug: store.slug, products: productCount, created: !existing };
}

async function main() {
    for (const store of STORES) {
        const result = await upsertStore(store);
        console.log(`${result.slug}: ${result.created ? "criada" : "atualizada"}, ${result.products} produtos`);
    }
}

main()
    .catch((error) => {
        console.error("Falha no seed das lojas demo:", error instanceof Error ? error.message : error);
        process.exitCode = 1;
    })
    .finally(() => prismaClient.$disconnect());
