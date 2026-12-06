// Item de uma rodada, no formato da comanda da cozinha (sem preço).
export const posRoundItemSelect = {
    id: true,
    name: true,
    quantity: true,
    note: true,
    sentAt: true,
    waiterName: true,
    printRequestedAt: true,
    printedAt: true,
    extras: { select: { name: true } }
} as const;
