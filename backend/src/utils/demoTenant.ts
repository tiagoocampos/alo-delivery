import { DemoStoreError } from "../errors/demo/DemoErrors.js";

// Loja demo navega e monta pedido, mas não grava pedido, cliente nem push.
// Lojas com isDemo = false passam direto, sem mudança nenhuma.
export function assertNotDemoTenant(tenant: { isDemo: boolean }) {
    if (tenant.isDemo) {
        throw new DemoStoreError();
    }
}
