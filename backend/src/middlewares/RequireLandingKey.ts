import { createHash, timingSafeEqual } from "crypto";
import { Request, Response, NextFunction } from "express";
import { LandingKeyInvalidError } from "../errors/lead/LeadErrors.js";

const digest = (value: string) => createHash("sha256").update(value).digest();

// Quem chama /public/leads é o servidor da landing (server action), nunca o
// navegador. Ele manda o segredo compartilhado em x-landing-key.
// Comparação em tempo constante (hash dos dois lados, mesmo tamanho sempre).
export function requireLandingKey(req: Request, _res: Response, next: NextFunction) {
    const expected = process.env.LANDING_API_KEY;
    const received = req.header("x-landing-key");

    if (!expected || !received || !timingSafeEqual(digest(received), digest(expected))) {
        throw new LandingKeyInvalidError();
    }

    return next();
}
