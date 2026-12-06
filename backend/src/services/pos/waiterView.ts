import { PosTableNotOpenError } from "../../errors/pos/PosErrors.js";
import type { loadPosTableDetail } from "./posTableHelpers.js";

type TableDetail = Awaited<ReturnType<typeof loadPosTableDetail>>;

// Mesa como o garçom vê: sem preços, totais nem pagamentos, e só se aberta.
export function waiterTableView(table: TableDetail) {
    if (table.status !== "aberta") {
        throw new PosTableNotOpenError();
    }

    return {
        id: table.id,
        label: table.label,
        status: table.status,
        openedAt: table.openedAt,
        items: table.items.map(item => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            note: item.note,
            roundNumber: item.roundNumber,
            sentAt: item.sentAt,
            waiterName: item.waiterName,
            printRequestedAt: item.printRequestedAt,
            printedAt: item.printedAt,
            extras: item.extras.map(extra => ({ name: extra.name }))
        }))
    };
}
