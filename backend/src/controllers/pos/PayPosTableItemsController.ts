import { Request, Response } from "express";
import { PayPosTableItemsService } from "../../services/pos/PayPosTableItemsService.js";

class PayPosTableItemsController {
    async handle(req: Request, res: Response) {
        const id = req.params.id as string;
        const { paymentMethod, clientId, items } = req.body;

        const payPosTableItemsService = new PayPosTableItemsService();
        const table = await payPosTableItemsService.execute({
            tenantId: req.auth.tenantId!,
            tableId: id,
            paymentMethod,
            clientId,
            items
        });

        return res.json(table);
    }
}

export { PayPosTableItemsController };
