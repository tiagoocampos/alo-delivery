import { Request, Response } from "express";
import { PosPrintService } from "../../services/pos/PosPrintService.js";

// Mesa e rodada vêm da URL; o tenant, sempre do token.
function roundRef(req: Request) {
    return {
        tenantId: req.auth.tenantId!,
        tableId: req.params.id as string,
        number: Number(req.params.number)
    };
}

class PosPrintController {
    async list(req: Request, res: Response) {
        return res.json(await new PosPrintService().list(req.auth.tenantId!));
    }

    async request(req: Request, res: Response) {
        await new PosPrintService().request(roundRef(req));
        return res.status(204).end();
    }

    async claim(req: Request, res: Response) {
        const result = await new PosPrintService().claim({ ...roundRef(req), claimId: req.body.claimId });
        return res.json(result);
    }

    async printed(req: Request, res: Response) {
        await new PosPrintService().printed({ ...roundRef(req), claimId: req.body?.claimId });
        return res.status(204).end();
    }

    async release(req: Request, res: Response) {
        await new PosPrintService().release({ ...roundRef(req), claimId: req.body.claimId });
        return res.status(204).end();
    }
}

export { PosPrintController };
