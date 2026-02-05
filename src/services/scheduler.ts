import cron from 'node-cron';
import { prisma } from '../config/db';
import { JupiterService } from './jupiter';
import { decrypt } from '../utils/crypto';
import { Keypair, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddress } from '@solana/spl-token';
import bs58 from 'bs58';

const jupiterService = new JupiterService();

const getBalance = async (connection: any, walletPubkey: PublicKey, mint: string): Promise<bigint> => {
    const isSol = mint === 'So11111111111111111111111111111111111111112';
    if (isSol) {
        return BigInt(await connection.getBalance(walletPubkey));
    } else {
        try {
            const ata = await getAssociatedTokenAddress(new PublicKey(mint), walletPubkey);
            const balance = await connection.getTokenAccountBalance(ata);
            return BigInt(balance.value.amount);
        } catch (e) {
            return BigInt(0); // ATA might not exist
        }
    }
};

export const startScheduler = () => {
    console.log('Starting DCA Scheduler (Custodial Mode)...');

    // Run every minute
    cron.schedule('* * * * *', async () => {
        console.log('Running DCA Job Check...');
        try {
            // 1. Fetch Bot Wallet
            const botUserWallet = await prisma.userWallet.findFirst({
                where: { isDefault: true }
            });

            if (!botUserWallet) {
                console.error('CRITICAL: No default Bot Wallet found. Skipping jobs.');
                return;
            }

            const privateKeyStr = decrypt(botUserWallet.encryptedPrivateKey);
            let botWallet: Keypair;
            try {
                botWallet = Keypair.fromSecretKey(bs58.decode(privateKeyStr));
            } catch (e) {
                botWallet = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(privateKeyStr)));
            }

            // 2. Find active schedules
            const schedules = await prisma.dcaSchedule.findMany({
                where: {
                    isActive: true,
                    cyclesExecuted: {
                        lt: prisma.dcaSchedule.fields.totalCycles
                    }
                }
            });

            for (const schedule of schedules) {
                try {
                    const lastRun = await prisma.tradeHistory.findFirst({
                        where: { dcaScheduleId: schedule.id, status: 'SUCCESS' },
                        orderBy: { timestamp: 'desc' }
                    });

                    const now = new Date();
                    let nextRunTime = new Date(schedule.createdAt);

                    if (lastRun) {
                        nextRunTime = new Date(lastRun.timestamp.getTime() + schedule.frequencySeconds * 1000);
                    }

                    if (now >= nextRunTime) {
                        console.log(`Executing Schedule ${schedule.id} for User ${schedule.userPublicKey}`);

                        // A. Check Balance Before
                        const balanceBefore = await getBalance(
                            (jupiterService as any).connection,
                            botWallet.publicKey,
                            schedule.outputMint
                        );

                        // B. Execute Swap
                        const txId = await jupiterService.executeSwap(
                            botWallet,
                            schedule.inputMint,
                            schedule.outputMint,
                            schedule.amountPerCycle
                        );

                        // Wait a bit for RPC to index balance change? 
                        // executeSwap confirms signature, so it should be mostly consistent, but let's wait 1s.
                        await new Promise(r => setTimeout(r, 2000));

                        // C. Check Balance After
                        const balanceAfter = await getBalance(
                            (jupiterService as any).connection,
                            botWallet.publicKey,
                            schedule.outputMint
                        );

                        const amountAuthored = balanceAfter - balanceBefore;
                        console.log(`Swap Complete. Received: ${amountAuthored.toString()}`);

                        let transferTxId = 'SKIPPED_ZERO';

                        // D. Execute Transfer to User
                        if (amountAuthored > BigInt(0)) {
                            transferTxId = await jupiterService.executeTransfer(
                                botWallet,
                                schedule.outputMint,
                                schedule.userPublicKey,
                                amountAuthored.toString()
                            );
                        }

                        // Log Success
                        await prisma.$transaction([
                            prisma.dcaSchedule.update({
                                where: { id: schedule.id },
                                data: { cyclesExecuted: { increment: 1 } }
                            }),
                            prisma.tradeHistory.create({
                                data: {
                                    dcaScheduleId: schedule.id,
                                    status: 'SUCCESS',
                                    txSignature: `${txId} | Transfer: ${transferTxId}`,
                                    inputAmount: schedule.amountPerCycle,
                                    outputAmount: amountAuthored.toString()
                                }
                            })
                        ]);
                    }
                } catch (err: any) {
                    console.error(`Error processing schedule ${schedule.id}:`, err);
                    await prisma.tradeHistory.create({
                        data: {
                            dcaScheduleId: schedule.id,
                            status: 'FAILED',
                            inputAmount: schedule.amountPerCycle,
                            errorLog: err.message
                        }
                    });
                }
            }

        } catch (error) {
            console.error('Scheduler Error:', error);
        }
    });
};
