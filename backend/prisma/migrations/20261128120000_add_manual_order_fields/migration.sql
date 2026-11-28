-- CreateEnum
CREATE TYPE "DeliveryType" AS ENUM ('delivery', 'pickup');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "change_for" INTEGER,
ADD COLUMN     "delivery_type" "DeliveryType" NOT NULL DEFAULT 'delivery',
ADD COLUMN     "note" TEXT,
ADD COLUMN     "source" TEXT;
