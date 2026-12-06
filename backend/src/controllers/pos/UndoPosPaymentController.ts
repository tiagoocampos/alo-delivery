import { Request, Response } from "express";
import { UndoPosPaymentService } from "../../services/pos/UndoPosPaymentService.js";

class UndoPosPaymentController {
    async handle(req: Request, res: Response) {
        const id = req.params.id as string;
        const paymentId = req.params.paymentId as string;

        const undoPosPaymentService = new UndoPosPaymentService();
        const table = await undoPosPaymentService.execute({
            tenantId: req.auth.tenantId!,
            tableId: id,
            paymentId
        });

        return res.json(table);
    }
}

export { UndoPosPaymentController };
