import { Request, Response } from "express";
import { ListLeadsService } from "../../services/lead/ListLeadsService.js";

class ListLeadsController {
    async handle(req: Request, res: Response) {
        const page = req.query.page ? Number(req.query.page) : undefined;
        const pageSize = req.query.pageSize ? Number(req.query.pageSize) : undefined;

        const leads = await new ListLeadsService().execute({ page, pageSize });

        return res.json(leads);
    }
}

export { ListLeadsController };
