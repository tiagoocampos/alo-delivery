import bcrypt from "bcrypt";
import { UserAlreadyExistsError } from "../../errors/tenant/TenantErrors.js";
import { WaiterNotFoundError } from "../../errors/user/WaiterErrors.js";
import prismaClient from "../../prisma/index.js";

const waiterSelect = { id: true, name: true, email: true, createdAt: true } as const;

class WaiterService {
    list(tenantId: string) {
        return prismaClient.user.findMany({
            where: { tenantId, role: "store_waiter" },
            orderBy: { name: "asc" },
            select: waiterSelect
        });
    }

    async create(tenantId: string, input: { name: string; email: string; password: string }) {
        // O login compara o e-mail exatamente como gravado.
        const email = input.email.trim().toLowerCase();

        const existing = await prismaClient.user.findUnique({ where: { email }, select: { id: true } });

        if (existing) {
            throw new UserAlreadyExistsError();
        }

        return prismaClient.user.create({
            data: {
                tenantId,
                name: input.name.trim(),
                email,
                passwordHash: await bcrypt.hash(input.password, 10),
                role: "store_waiter"
            },
            select: waiterSelect
        });
    }

    // Apaga o usuário. As rodadas guardam o nome, então o histórico continua.
    async remove(tenantId: string, id: string) {
        const { count } = await prismaClient.user.deleteMany({
            where: { id, tenantId, role: "store_waiter" }
        });

        if (count === 0) {
            throw new WaiterNotFoundError();
        }
    }
}

export { WaiterService };
