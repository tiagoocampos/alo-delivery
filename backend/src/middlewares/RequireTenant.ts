import { Request, Response, NextFunction } from "express";
import { ForbiddenRoleError, TenantRequiredError } from "../errors/auth/AuthErrors.js";
import { InvalidToken } from "../errors/InvalidToken.js";
import prismaClient from "../prisma/index.js";

// Usado por todas as rotas do painel. O garçom é recusado aqui, então qualquer
// rota nova já nasce fechada para ele.
export function requireTenant(req: Request, res: Response, next: NextFunction) {

    if (!req.auth?.tenantId) {
        throw new TenantRequiredError();
    }

    if (req.auth.role === "store_waiter") {
        throw new ForbiddenRoleError();
    }

    return next();
}

// Só nas rotas liberadas para o garçom (mesas e rodadas).
export async function requireTenantAllowWaiter(req: Request, _res: Response, next: NextFunction) {

    if (!req.auth?.tenantId) {
        throw new TenantRequiredError();
    }

    // Garçom removido perde o acesso na hora, sem esperar o token vencer.
    if (req.auth.role === "store_waiter") {
        const user = await prismaClient.user.findFirst({
            where: { id: req.auth.userId, tenantId: req.auth.tenantId, role: "store_waiter", isActive: true },
            select: { id: true }
        });

        if (!user) {
            throw new InvalidToken();
        }
    }

    return next();
}
