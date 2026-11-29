import { z } from "zod";

export const createLeadSchema = z.object({
    body: z.object({
        name: z.string().trim().min(2, { message: "Informe seu nome" }).max(100),
        businessName: z.string().trim().min(2, { message: "Informe o nome do negócio" }).max(120),
        whatsapp: z
            .string()
            .trim()
            .min(8, { message: "WhatsApp inválido" })
            .max(20, { message: "WhatsApp inválido" })
            .regex(/^[\d\s()+.-]+$/, { message: "WhatsApp inválido" })
            .refine((value) => value.replace(/\D/g, "").length >= 8, { message: "WhatsApp inválido" }),
        businessType: z.string().trim().min(1, { message: "Informe o tipo de negócio" }).max(60),
        // Honeypot: campo escondido na landing. Gente de verdade deixa vazio.
        website: z.string().max(500).optional(),
    }),
});

export const listLeadsSchema = z.object({
    query: z.object({
        page: z.coerce.number().int().min(1).optional(),
        pageSize: z.coerce.number().int().min(1).max(100).optional(),
    }),
});
