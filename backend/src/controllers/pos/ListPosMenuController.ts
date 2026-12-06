import { Request, Response } from "express";
import { ListPosMenuService } from "../../services/pos/ListPosMenuService.js";

class ListPosMenuController {
    async handle(req: Request, res: Response) {
        const listPosMenuService = new ListPosMenuService();

        return res.json(await listPosMenuService.execute({ tenantId: req.auth.tenantId! }));
    }
}

export { ListPosMenuController };
