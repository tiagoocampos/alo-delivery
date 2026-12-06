import { AppError } from "../AppError.js";

export class WaiterNotFoundError extends AppError {
    constructor() {
        super("Garçom não encontrado", 404);
        this.name = "WaiterNotFoundError";
        Object.setPrototypeOf(this, WaiterNotFoundError.prototype);
    }
}
