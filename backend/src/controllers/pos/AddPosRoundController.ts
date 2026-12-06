import { Request, Response } from "express";
import { AddPosRoundService } from "../../services/pos/AddPosRoundService.js";
import { waiterTableView } from "../../services/pos/waiterView.js";

class AddPosRoundController {
    async handle(req: Request, res: Response) {
        const id = req.params.id as string;
        const { clientId, items } = req.body;

        const isWaiter = req.auth.role === "store_waiter";

        const addPosRoundService = new AddPosRoundService();
        const result = await addPosRoundService.execute({
            tenantId: req.auth.tenantId!,
            tableId: id,
            userId: req.auth.userId,
            isWaiter,
            clientId,
            items
        });

        return res.status(201).json(
            isWaiter ? { table: waiterTableView(result.table), round: result.round } : result
        );
    }
}

export { AddPosRoundController };
