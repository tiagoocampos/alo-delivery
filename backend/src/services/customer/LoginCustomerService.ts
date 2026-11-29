import { compare } from "bcrypt";
import jwt from "jsonwebtoken";
import { TenantNotFoundError } from "../../errors/tenant/TenantErrors.js";
import { CustomerNotFoundError } from "../../errors/customer/CustomerErrors.js";
import prismaClient from "../../prisma/index.js";
import { assertNotDemoTenant } from "../../utils/demoTenant.js";

interface LoginCustomerServiceProps {
    slug: string;
    phone: string;
    password: string;
}

class LoginCustomerService {
    async execute({ slug, phone, password }: LoginCustomerServiceProps) {

        const tenant = await prismaClient.tenant.findUnique({
            where: { slug },
            select: { id: true, isDemo: true }
        });

        if (!tenant) {
            throw new TenantNotFoundError();
        }

        assertNotDemoTenant(tenant);

        const customer = await prismaClient.customer.findUnique({
            where: {
                tenantId_phone: {
                    tenantId: tenant.id,
                    phone
                }
            }
        });

        // Senha errada devolve o mesmo erro de telefone inexistente, de
        // propósito, pra não entregar quais telefones estão cadastrados.
        if (!customer) {
            throw new CustomerNotFoundError();
        }

        const passwordMatch = await compare(password, customer.passwordHash);
        if (!passwordMatch) {
            throw new CustomerNotFoundError();
        }

        const token = jwt.sign({
            tenantId: customer.tenantId,
            type: "customer",
        }, process.env.JWT_SECRET as string, {
            subject: customer.id,
            expiresIn: "1d"
        });

        return {
            token,
            customer: {
                id: customer.id,
                name: customer.name,
                phone: customer.phone,
                email: customer.email
            }
        };
    }
}

export { LoginCustomerService };
