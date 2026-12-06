-- A migration 20261206000409_test removeu o que a 20261205140000_add_waiters criou.
-- Esta recoloca (mesmo conteúdo). Só adiciona.
ALTER TYPE "Role" ADD VALUE 'store_waiter';

ALTER TABLE "order_items"
    ADD COLUMN "sent_by_user_id" TEXT,
    ADD COLUMN "waiter_name" TEXT,
    ADD COLUMN "print_requested_at" TIMESTAMP(3),
    ADD COLUMN "print_claim_id" TEXT,
    ADD COLUMN "print_claimed_at" TIMESTAMP(3),
    ADD COLUMN "printed_at" TIMESTAMP(3);
