import { AppError } from "../AppError.js";

export class LandingKeyInvalidError extends AppError {
    constructor() {
        super("Não autorizado", 401);
        this.name = "LandingKeyInvalidError";
        Object.setPrototypeOf(this, LandingKeyInvalidError.prototype);
    }
}
