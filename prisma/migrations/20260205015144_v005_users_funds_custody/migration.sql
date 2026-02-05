/*
  Warnings:

  - You are about to drop the column `encryptedPrivateKey` on the `DcaSchedule` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "DcaSchedule" DROP COLUMN "encryptedPrivateKey",
ADD COLUMN     "depositTxSignature" TEXT;

-- AlterTable
ALTER TABLE "UserWallet" ADD COLUMN     "isDefault" BOOLEAN NOT NULL DEFAULT true;
