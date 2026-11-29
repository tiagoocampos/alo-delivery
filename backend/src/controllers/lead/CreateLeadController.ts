import { Request, Response } from "express";
import { createLeadSchema } from "../../schemas/leadSchema.js";
import { CreateLeadService } from "../../services/lead/CreateLeadService.js";

class CreateLeadController {
    async handle(req: Request, res: Response) {
        // Reparse para aplicar o trim do Zod (validateSchema só valida, não reescreve o body).
        const body = createLeadSchema.parse({ body: req.body }).body;

        const result = await new CreateLeadService().execute(body);

        // Duplicado nas últimas 24 h: sucesso sem criar outro registro.
        return res.status(result === "duplicate" ? 200 : 201).json({ ok: true });
    }
}

export { CreateLeadController };
