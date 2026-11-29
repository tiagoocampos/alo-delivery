import { AppError } from "../AppError.js";

// Loja de demonstração (iframe da landing): o front reconhece pelo code "DEMO_STORE".
export class DemoStoreError extends AppError {
    constructor() {
        super("Esta é uma loja de demonstração. Nenhum pedido foi enviado.", 403, { code: "DEMO_STORE" });
        this.name = "DemoStoreError";
        Object.setPrototypeOf(this, DemoStoreError.prototype);
    }
}
