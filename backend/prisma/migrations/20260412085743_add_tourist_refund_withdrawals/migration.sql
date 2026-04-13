-- CreateTable
CREATE TABLE "tourist_refund_withdrawals" (
    "id" TEXT NOT NULL,
    "touristId" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "status" "WithdrawalStatus" NOT NULL DEFAULT 'PENDING',
    "withdrawalMethod" TEXT NOT NULL DEFAULT 'paypal',
    "paypalEmail" TEXT,
    "paypalPayoutId" TEXT,
    "accountName" TEXT,
    "accountNumber" TEXT,
    "bankName" TEXT,
    "swiftCode" TEXT,
    "khaltiId" TEXT,
    "rejectionReason" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tourist_refund_withdrawals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tourist_refund_withdrawals_touristId_idx" ON "tourist_refund_withdrawals"("touristId");

-- AddForeignKey
ALTER TABLE "tourist_refund_withdrawals" ADD CONSTRAINT "tourist_refund_withdrawals_touristId_fkey" FOREIGN KEY ("touristId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
