import { Request, Response } from "express";
import { WaiterService } from "../../services/team/WaiterService.js";

class WaiterController {
    async list(req: Request, res: Response) {
        return res.json(await new WaiterService().list(req.auth.tenantId!));
    }

    async create(req: Request, res: Response) {
        const { name, email, password } = req.body;
        const waiter = await new WaiterService().create(req.auth.tenantId!, { name, email, password });
        return res.status(201).json(waiter);
    }

    async remove(req: Request, res: Response) {
        await new WaiterService().remove(req.auth.tenantId!, req.params.id as string);
        return res.status(204).end();
    }
}

export { WaiterController };
