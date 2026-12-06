-- Pagamento parcial de mesa (PDV). Só adiciona: tabela nova e uma coluna opcional.

-- CreateTable
CREATE TABLE "pos_payments" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "amount" INTEGER NOT NULL,
    "client_id" TEXT,
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pos_payments_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "payment_id" TEXT;

-- CreateIndex
CREATE INDEX "pos_payments_tenant_id_paid_at_idx" ON "pos_payments"("tenant_id", "paid_at");

-- CreateIndex
CREATE UNIQUE INDEX "pos_payments_order_id_client_id_key" ON "pos_payments"("order_id", "client_id");

-- AddForeignKey
ALTER TABLE "pos_payments" ADD CONSTRAINT "pos_payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "pos_payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
