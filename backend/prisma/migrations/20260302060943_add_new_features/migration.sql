/*
  Warnings:

  - The values [BACKPACKER,MID_RANGE] on the enum `TravelStyle` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the `place_recommendations` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `user_badges` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[journalId]` on the table `trip_groups` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[budgetId]` on the table `trip_groups` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "Visibility" AS ENUM ('PRIVATE', 'FOLLOWERS_ONLY', 'PUBLIC');

-- CreateEnum
CREATE TYPE "CollaboratorRole" AS ENUM ('VIEWER', 'EDITOR', 'CO_AUTHOR');

-- CreateEnum
CREATE TYPE "ExpenseCategory" AS ENUM ('FOOD', 'TRANSPORT', 'ACCOMMODATION', 'ACTIVITIES', 'SHOPPING', 'ENTERTAINMENT', 'MEDICAL', 'OTHER');

-- CreateEnum
CREATE TYPE "SplitMethod" AS ENUM ('EQUAL', 'CUSTOM', 'PERCENTAGE');

-- AlterEnum
ALTER TYPE "GroupMemberRole" ADD VALUE 'CREATOR';

-- AlterEnum
BEGIN;
CREATE TYPE "TravelStyle_new" AS ENUM ('BUDGET', 'MODERATE', 'LUXURY', 'BACKPACKING', 'ADVENTURE', 'CULTURAL', 'RELAXATION');
ALTER TABLE "users" ALTER COLUMN "travelStyle" TYPE "TravelStyle_new" USING ("travelStyle"::text::"TravelStyle_new");
ALTER TABLE "trip_groups" ALTER COLUMN "travelStyle" TYPE "TravelStyle_new" USING ("travelStyle"::text::"TravelStyle_new");
ALTER TYPE "TravelStyle" RENAME TO "TravelStyle_old";
ALTER TYPE "TravelStyle_new" RENAME TO "TravelStyle";
DROP TYPE "TravelStyle_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "place_recommendations" DROP CONSTRAINT "place_recommendations_userId_fkey";

-- DropForeignKey
ALTER TABLE "user_badges" DROP CONSTRAINT "user_badges_userId_fkey";

-- AlterTable
ALTER TABLE "buddy_requests" ADD COLUMN     "destination" TEXT,
ADD COLUMN     "endDate" TIMESTAMP(3),
ADD COLUMN     "startDate" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "trip_groups" ADD COLUMN     "budgetId" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "coverImage" TEXT,
ADD COLUMN     "currentMembers" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "journalId" TEXT,
ADD COLUMN     "requireApproval" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- DropTable
DROP TABLE "place_recommendations";

-- DropTable
DROP TABLE "user_badges";

-- CreateTable
CREATE TABLE "saved_posts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "savedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "travel_journals" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "destination" TEXT,
    "coverImage" TEXT,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "visibility" "Visibility" NOT NULL DEFAULT 'PUBLIC',
    "budgetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "travel_journals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_entries" (
    "id" TEXT NOT NULL,
    "journalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "country" TEXT,
    "region" TEXT,
    "city" TEXT,
    "place" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "mood" TEXT,
    "weather" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journal_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_collaborators" (
    "id" TEXT NOT NULL,
    "journalId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "CollaboratorRole" NOT NULL DEFAULT 'VIEWER',
    "invitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journal_collaborators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budget_trackers" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "totalBudget" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "budget_trackers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "id" TEXT NOT NULL,
    "budgetId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" "ExpenseCategory" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "description" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "location" TEXT,
    "receiptUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expense_splits" (
    "id" TEXT NOT NULL,
    "expenseId" TEXT NOT NULL,
    "payerId" TEXT NOT NULL,
    "debtorId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "method" "SplitMethod" NOT NULL DEFAULT 'EQUAL',
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "expense_splits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tour_connections" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tourId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "optedIn" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tour_connections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "saved_posts_userId_idx" ON "saved_posts"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "saved_posts_userId_postId_key" ON "saved_posts"("userId", "postId");

-- CreateIndex
CREATE UNIQUE INDEX "travel_journals_budgetId_key" ON "travel_journals"("budgetId");

-- CreateIndex
CREATE INDEX "travel_journals_userId_idx" ON "travel_journals"("userId");

-- CreateIndex
CREATE INDEX "travel_journals_destination_idx" ON "travel_journals"("destination");

-- CreateIndex
CREATE INDEX "travel_journals_visibility_idx" ON "travel_journals"("visibility");

-- CreateIndex
CREATE INDEX "journal_entries_journalId_idx" ON "journal_entries"("journalId");

-- CreateIndex
CREATE INDEX "journal_entries_date_idx" ON "journal_entries"("date");

-- CreateIndex
CREATE INDEX "journal_collaborators_journalId_idx" ON "journal_collaborators"("journalId");

-- CreateIndex
CREATE INDEX "journal_collaborators_userId_idx" ON "journal_collaborators"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "journal_collaborators_journalId_userId_key" ON "journal_collaborators"("journalId", "userId");

-- CreateIndex
CREATE INDEX "budget_trackers_userId_idx" ON "budget_trackers"("userId");

-- CreateIndex
CREATE INDEX "expenses_budgetId_idx" ON "expenses"("budgetId");

-- CreateIndex
CREATE INDEX "expenses_userId_idx" ON "expenses"("userId");

-- CreateIndex
CREATE INDEX "expenses_date_idx" ON "expenses"("date");

-- CreateIndex
CREATE INDEX "expense_splits_expenseId_idx" ON "expense_splits"("expenseId");

-- CreateIndex
CREATE INDEX "expense_splits_payerId_idx" ON "expense_splits"("payerId");

-- CreateIndex
CREATE INDEX "expense_splits_debtorId_idx" ON "expense_splits"("debtorId");

-- CreateIndex
CREATE INDEX "tour_connections_tourId_date_idx" ON "tour_connections"("tourId", "date");

-- CreateIndex
CREATE INDEX "tour_connections_userId_idx" ON "tour_connections"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "tour_connections_userId_tourId_date_key" ON "tour_connections"("userId", "tourId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "trip_groups_journalId_key" ON "trip_groups"("journalId");

-- CreateIndex
CREATE UNIQUE INDEX "trip_groups_budgetId_key" ON "trip_groups"("budgetId");

-- AddForeignKey
ALTER TABLE "trip_groups" ADD CONSTRAINT "trip_groups_journalId_fkey" FOREIGN KEY ("journalId") REFERENCES "travel_journals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_groups" ADD CONSTRAINT "trip_groups_budgetId_fkey" FOREIGN KEY ("budgetId") REFERENCES "budget_trackers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_posts" ADD CONSTRAINT "saved_posts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_posts" ADD CONSTRAINT "saved_posts_postId_fkey" FOREIGN KEY ("postId") REFERENCES "travel_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "travel_journals" ADD CONSTRAINT "travel_journals_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "travel_journals" ADD CONSTRAINT "travel_journals_budgetId_fkey" FOREIGN KEY ("budgetId") REFERENCES "budget_trackers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_journalId_fkey" FOREIGN KEY ("journalId") REFERENCES "travel_journals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_collaborators" ADD CONSTRAINT "journal_collaborators_journalId_fkey" FOREIGN KEY ("journalId") REFERENCES "travel_journals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_collaborators" ADD CONSTRAINT "journal_collaborators_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_trackers" ADD CONSTRAINT "budget_trackers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_budgetId_fkey" FOREIGN KEY ("budgetId") REFERENCES "budget_trackers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense_splits" ADD CONSTRAINT "expense_splits_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "expenses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense_splits" ADD CONSTRAINT "expense_splits_payerId_fkey" FOREIGN KEY ("payerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense_splits" ADD CONSTRAINT "expense_splits_debtorId_fkey" FOREIGN KEY ("debtorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_connections" ADD CONSTRAINT "tour_connections_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_connections" ADD CONSTRAINT "tour_connections_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "tours"("id") ON DELETE CASCADE ON UPDATE CASCADE;
