-- AlterTable
ALTER TABLE "blogs" ALTER COLUMN "author_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "comments" ALTER COLUMN "reader_id" DROP NOT NULL;
