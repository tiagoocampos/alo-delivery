import { Request, Response } from "express";
import { ListPosTablesService } from "../../services/pos/ListPosTablesService.js";

class ListPosTablesController {
    async handle(req: Request, res: Response) {
        const listPosTablesService = new ListPosTablesService();
        const tables = await listPosTablesService.execute({
            tenantId: req.auth.tenantId!
        });

        // O garçom não vê valores.
        if (req.auth.role === "store_waiter") {
            return res.json(tables.map(({ total, ...table }) => table));
        }

        return res.json(tables);
    }
}

export { ListPosTablesController };
