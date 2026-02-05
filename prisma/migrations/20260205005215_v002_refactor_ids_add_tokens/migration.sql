-- CreateTable
CREATE TABLE "DcaSchedule" (
    "id" BIGSERIAL NOT NULL,
    "userPublicKey" TEXT NOT NULL,
    "inputMint" TEXT NOT NULL,
    "outputMint" TEXT NOT NULL,
    "amountPerCycle" TEXT NOT NULL,
    "frequencySeconds" INTEGER NOT NULL,
    "totalCycles" INTEGER NOT NULL,
    "cyclesExecuted" INTEGER NOT NULL DEFAULT 0,
    "encryptedPrivateKey" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DcaSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TradeHistory" (
    "id" BIGSERIAL NOT NULL,
    "dcaScheduleId" BIGINT NOT NULL,
    "txSignature" TEXT,
    "status" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "inputAmount" TEXT NOT NULL,
    "outputAmount" TEXT,
    "errorLog" TEXT,

    CONSTRAINT "TradeHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Token" (
    "id" BIGSERIAL NOT NULL,
    "symbol" TEXT NOT NULL,
    "mint" TEXT NOT NULL,
    "decimals" INTEGER NOT NULL,
    "logoURI" TEXT,
    "isStable" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Token_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Token_symbol_key" ON "Token"("symbol");

-- CreateIndex
CREATE UNIQUE INDEX "Token_mint_key" ON "Token"("mint");

-- AddForeignKey
ALTER TABLE "TradeHistory" ADD CONSTRAINT "TradeHistory_dcaScheduleId_fkey" FOREIGN KEY ("dcaScheduleId") REFERENCES "DcaSchedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Seed Data (Tokens)
INSERT INTO "Token" ("symbol", "mint", "decimals", "isStable", "logoURI") VALUES
('SOL', 'So11111111111111111111111111111111111111112', 9, false, 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png'),
('USDC', 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 6, true, 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png'),
('USDT', 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', 6, true, 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB/logo.png'),
('cbBTC', 'cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij', 8, false, NULL),
('ETH (Portal)', '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', 8, false, 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs/logo.png'),
('JUP', 'JUPyiwrYJFskUPiHa7hkeR8VUtkqj82h7RnKJhUMMC', 6, false, 'https://static.jup.ag/jup/icon.png');

