import { Request, Response } from 'express';
import { CreateManualOrderService } from '../../services/order/CreateManualOrderService.js';
import { normalizePhone } from '../../utils/phone.js';

class CreateManualOrderController {
    async handle(req: Request, res: Response) {
        const { clientId, deliveryType, customerName, customerPhone, address, paymentMethod, changeFor, note, deliveryFee, items } = req.body;

        const service = new CreateManualOrderService();
        const order = await service.execute({
            // tenantId sempre do token, nunca do corpo.
            tenantId: req.auth.tenantId!,
            clientId,
            deliveryType,
            customerName: customerName.trim(),
            customerPhone: normalizePhone(customerPhone),
            address: typeof address === "string" ? address.trim() || undefined : undefined,
            paymentMethod,
            changeFor,
            note: typeof note === "string" ? note.trim() || undefined : undefined,
            deliveryFee,
            items
        });

        return res.status(201).json(order);
    }
}

export { CreateManualOrderController };
