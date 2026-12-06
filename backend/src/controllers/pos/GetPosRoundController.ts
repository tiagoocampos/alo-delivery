import { Request, Response } from "express";
import { GetPosRoundService } from "../../services/pos/GetPosRoundService.js";

class GetPosRoundController {
    async handle(req: Request, res: Response) {
        const id = req.params.id as string;
        const number = Number(req.params.number);

        const getPosRoundService = new GetPosRoundService();
        const round = await getPosRoundService.execute({
            tenantId: req.auth.tenantId!,
            tableId: id,
            number
        });

        return res.json(round);
    }
}

export { GetPosRoundController };
