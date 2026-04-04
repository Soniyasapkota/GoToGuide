-- AlterTable
ALTER TABLE "withdrawals" ADD COLUMN     "khaltiId" TEXT,
ADD COLUMN     "paypalEmail" TEXT,
ADD COLUMN     "paypalPayoutId" TEXT,
ADD COLUMN     "withdrawalMethod" TEXT NOT NULL DEFAULT 'bank',
ALTER COLUMN "accountName" DROP NOT NULL,
ALTER COLUMN "accountNumber" DROP NOT NULL,
ALTER COLUMN "bankName" DROP NOT NULL;
