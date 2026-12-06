import { z } from "zod";

export const createWaiterSchema =
    z.object({
        body: z.object({
            name: z
                .string()
                .trim()
                .min(1, { message: "O nome é obrigatório" })
                .max(60, { message: "O nome deve ter no máximo 60 caracteres" }),
            email: z.string().trim().email({ message: "E-mail inválido" }),
            password: z
                .string()
                .min(6, { message: "A senha deve ter no mínimo 6 caracteres" })
                .max(72, { message: "A senha deve ter no máximo 72 caracteres" }),
        })
    })

export const removeWaiterSchema =
    z.object({
        params: z.object({
            id: z.string().uuid({ message: "Garçom inválido" }),
        })
    })
