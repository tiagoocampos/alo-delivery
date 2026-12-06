-- Rodadas de lançamento na mesa (comanda da cozinha). Só adiciona colunas opcionais.

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "round_client_id" TEXT,
ADD COLUMN     "round_number" INTEGER,
ADD COLUMN     "sent_at" TIMESTAMP(3);
