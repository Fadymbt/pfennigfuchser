/*
  Warnings:

  - A unique constraint covering the columns `[cancels_invoice_id]` on the table `invoices` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[business_id,number]` on the table `invoices` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "InvoiceType" AS ENUM ('invoice', 'cancellation');

-- CreateEnum
CREATE TYPE "InvoiceAction" AS ENUM ('created', 'submitted', 'returned', 'sent', 'paid', 'unpaid', 'cancelled');

-- AlterTable
ALTER TABLE "invoices" ADD COLUMN     "buyer" JSONB,
ADD COLUMN     "cancels_invoice_id" UUID,
ADD COLUMN     "due_date" DATE,
ADD COLUMN     "gross_cents" INTEGER,
ADD COLUMN     "issue_date" DATE,
ADD COLUMN     "net_cents" INTEGER,
ADD COLUMN     "number" TEXT,
ADD COLUMN     "paid_at" TIMESTAMPTZ(3),
ADD COLUMN     "seller" JSONB,
ADD COLUMN     "sent_at" TIMESTAMPTZ(3),
ADD COLUMN     "type" "InvoiceType" NOT NULL DEFAULT 'invoice',
ADD COLUMN     "vat" JSONB,
ADD COLUMN     "vat_cents" INTEGER,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "invoice_events" (
    "id" UUID NOT NULL,
    "action" "InvoiceAction" NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "user_id" UUID,
    "invoice_id" UUID NOT NULL,

    CONSTRAINT "invoice_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "number_sequences" (
    "business_id" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "last_value" INTEGER NOT NULL,

    CONSTRAINT "number_sequences_pkey" PRIMARY KEY ("business_id","year")
);

-- CreateIndex
CREATE INDEX "invoice_events_invoice_id_idx" ON "invoice_events"("invoice_id");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_cancels_invoice_id_key" ON "invoices"("cancels_invoice_id");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_business_id_number_key" ON "invoices"("business_id", "number");

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_cancels_invoice_id_fkey" FOREIGN KEY ("cancels_invoice_id") REFERENCES "invoices"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_events" ADD CONSTRAINT "invoice_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_events" ADD CONSTRAINT "invoice_events_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "number_sequences" ADD CONSTRAINT "number_sequences_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Written by hand: a sent invoice must not change anymore, not even through a
-- mistake in the code of the API. Only the payment and the status may change,
-- and the author becomes empty if that account is deleted.
CREATE FUNCTION protect_sent_invoice() RETURNS trigger AS $$
DECLARE
  changeable TEXT[] := ARRAY['status', 'paid_at', 'created_by'];
BEGIN
  IF OLD.sent_at IS NOT NULL
    AND to_jsonb(NEW) - changeable <> to_jsonb(OLD) - changeable
  THEN
    RAISE EXCEPTION 'A sent invoice cannot be changed';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER protect_sent_invoice BEFORE UPDATE ON "invoices"
  FOR EACH ROW EXECUTE FUNCTION protect_sent_invoice();

CREATE FUNCTION protect_sent_invoice_lines() RETURNS trigger AS $$
BEGIN
  IF EXISTS (
    SELECT FROM "invoices"
    WHERE "id" IN (OLD.invoice_id, NEW.invoice_id) AND "sent_at" IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'The lines of a sent invoice cannot be changed';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER protect_sent_invoice_lines
  BEFORE INSERT OR UPDATE OR DELETE ON "invoice_lines"
  FOR EACH ROW EXECUTE FUNCTION protect_sent_invoice_lines();
