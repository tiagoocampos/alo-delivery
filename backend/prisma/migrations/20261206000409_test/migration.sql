/*
  Warnings:

  - The values [store_waiter] on the enum `Role` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `print_claim_id` on the `order_items` table. All the data in the column will be lost.
  - You are about to drop the column `print_claimed_at` on the `order_items` table. All the data in the column will be lost.
  - You are about to drop the column `print_requested_at` on the `order_items` table. All the data in the column will be lost.
  - You are about to drop the column `printed_at` on the `order_items` table. All the data in the column will be lost.
  - You are about to drop the column `sent_by_user_id` on the `order_items` table. All the data in the column will be lost.
  - You are about to drop the column `waiter_name` on the `order_items` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('platform_admin', 'store_owner', 'store_staff');
ALTER TABLE "public"."users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'store_staff';
COMMIT;

-- AlterTable
ALTER TABLE "order_items" DROP COLUMN "print_claim_id",
DROP COLUMN "print_claimed_at",
DROP COLUMN "print_requested_at",
DROP COLUMN "printed_at",
DROP COLUMN "sent_by_user_id",
DROP COLUMN "waiter_name";
