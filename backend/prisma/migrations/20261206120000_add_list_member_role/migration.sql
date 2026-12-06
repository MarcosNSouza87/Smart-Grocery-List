-- AlterTable
ALTER TABLE "ListMember" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'MEMBER';

-- Existing lists: the first member of each list becomes its owner
UPDATE "ListMember" SET "role" = 'OWNER'
WHERE rowid IN (SELECT MIN(rowid) FROM "ListMember" GROUP BY "listId");
