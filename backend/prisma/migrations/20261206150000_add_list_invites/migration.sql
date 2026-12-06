-- AlterTable
ALTER TABLE "List" ADD COLUMN "inviteCode" TEXT;
ALTER TABLE "List" ADD COLUMN "inviteExpiresAt" DATETIME;

-- CreateIndex
CREATE UNIQUE INDEX "List_inviteCode_key" ON "List"("inviteCode");
