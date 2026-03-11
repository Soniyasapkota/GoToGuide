-- AlterTable
ALTER TABLE "budget_trackers" ADD COLUMN     "isGroup" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "budget_participants" (
    "id" TEXT NOT NULL,
    "budgetId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "shareAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "budget_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budget_contributions" (
    "id" TEXT NOT NULL,
    "budgetId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "note" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "budget_contributions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "budget_participants_budgetId_idx" ON "budget_participants"("budgetId");

-- CreateIndex
CREATE INDEX "budget_participants_userId_idx" ON "budget_participants"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "budget_participants_budgetId_userId_key" ON "budget_participants"("budgetId", "userId");

-- CreateIndex
CREATE INDEX "budget_contributions_budgetId_idx" ON "budget_contributions"("budgetId");

-- CreateIndex
CREATE INDEX "budget_contributions_userId_idx" ON "budget_contributions"("userId");

-- AddForeignKey
ALTER TABLE "budget_participants" ADD CONSTRAINT "budget_participants_budgetId_fkey" FOREIGN KEY ("budgetId") REFERENCES "budget_trackers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_participants" ADD CONSTRAINT "budget_participants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_contributions" ADD CONSTRAINT "budget_contributions_budgetId_fkey" FOREIGN KEY ("budgetId") REFERENCES "budget_trackers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_contributions" ADD CONSTRAINT "budget_contributions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
