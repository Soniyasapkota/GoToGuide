-- CreateTable
CREATE TABLE "admin_withdrawals" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "withdrawalMethod" TEXT NOT NULL DEFAULT 'bank',
    "paypalEmail" TEXT,
    "paypalPayoutId" TEXT,
    "accountName" TEXT,
    "accountNumber" TEXT,
    "bankName" TEXT,
    "swiftCode" TEXT,
    "rejectionReason" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_withdrawals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_withdrawals_adminId_idx" ON "admin_withdrawals"("adminId");

-- CreateIndex
CREATE INDEX "admin_withdrawals_status_idx" ON "admin_withdrawals"("status");

-- AddForeignKey
ALTER TABLE "admin_withdrawals" ADD CONSTRAINT "admin_withdrawals_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
