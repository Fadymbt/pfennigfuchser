/*
  Warnings:

  - A unique constraint covering the columns `[id,business_id]` on the table `departments` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "department_members" (
    "department_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "business_id" UUID NOT NULL,

    CONSTRAINT "department_members_pkey" PRIMARY KEY ("department_id","user_id")
);

-- CreateTable
CREATE TABLE "invitations" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "department_ids" UUID[],
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "business_id" UUID NOT NULL,

    CONSTRAINT "invitations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "department_members_user_id_business_id_idx" ON "department_members"("user_id", "business_id");

-- CreateIndex
CREATE UNIQUE INDEX "invitations_token_hash_key" ON "invitations"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "invitations_business_id_email_key" ON "invitations"("business_id", "email");

-- CreateIndex
CREATE UNIQUE INDEX "departments_id_business_id_key" ON "departments"("id", "business_id");

-- AddForeignKey
ALTER TABLE "department_members" ADD CONSTRAINT "department_members_department_id_business_id_fkey" FOREIGN KEY ("department_id", "business_id") REFERENCES "departments"("id", "business_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department_members" ADD CONSTRAINT "department_members_user_id_business_id_fkey" FOREIGN KEY ("user_id", "business_id") REFERENCES "memberships"("user_id", "business_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
