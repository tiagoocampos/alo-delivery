import { Request, Response } from "express";
import { GetPosTableService } from "../../services/pos/GetPosTableService.js";
import { waiterTableView } from "../../services/pos/waiterView.js";

class GetPosTableController {
    async handle(req: Request, res: Response) {
        const id = req.params.id as string;

        const getPosTableService = new GetPosTableService();
        const table = await getPosTableService.execute({
            tenantId: req.auth.tenantId!,
            tableId: id
        });

        return res.json(req.auth.role === "store_waiter" ? waiterTableView(table) : table);
    }
}

export { GetPosTableController };
