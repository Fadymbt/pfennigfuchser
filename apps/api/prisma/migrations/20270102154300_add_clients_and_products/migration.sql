-- CreateEnum
CREATE TYPE "Unit" AS ENUM ('piece', 'hour', 'day', 'month', 'kilometer', 'flat_rate');

-- CreateEnum
CREATE TYPE "VatRate" AS ENUM ('standard', 'reduced', 'zero');

-- CreateTable
CREATE TABLE "clients" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "street" TEXT NOT NULL,
    "postal_code" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'DE',
    "email" TEXT,
    "vat_id" TEXT,
    "buyer_reference" TEXT,
    "archived_at" TIMESTAMPTZ(3),
    "business_id" UUID NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "unit" "Unit" NOT NULL,
    "unit_price_cents" INTEGER NOT NULL,
    "vat_rate" "VatRate" NOT NULL,
    "archived_at" TIMESTAMPTZ(3),
    "business_id" UUID NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "clients_business_id_name_idx" ON "clients"("business_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "clients_id_business_id_key" ON "clients"("id", "business_id");

-- CreateIndex
CREATE INDEX "products_business_id_name_idx" ON "products"("business_id", "name");

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
