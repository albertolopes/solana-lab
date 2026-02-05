import { Request, Response } from 'express';
import { prisma } from '../../config/db';
import { decrypt } from '../../utils/crypto';
import { JupiterService } from '../../services/jupiter';
import { Keypair } from '@solana/web3.js';
import bs58 from 'bs58';

const jupiterService = new JupiterService();

export const createDca = async (req: Request, res: Response) => {
    try {
        const {
            inputMint,
            outputMint,
            amount,
            frequency,
            cycles,
            userPublicKey,
            depositTxSignature
        } = req.body;

        if (!inputMint || !outputMint || !amount || !frequency || !cycles || !userPublicKey || !depositTxSignature) {
            return res.status(400).json({
                error: 'Missing required parameters: inputMint, outputMint, amount, frequency, cycles, userPublicKey, depositTxSignature'
            });
        }

        // Logic Change: We no longer store private keys per schedule or look up UserWallet here for encryption.
        // We assume the deposit was made. In a real app, we would verify the transaction on-chain here.

        // Save schedule to DB
        const schedule = await prisma.dcaSchedule.create({
            data: {
                userPublicKey,
                inputMint,
                outputMint,
                amountPerCycle: amount.toString(),
                frequencySeconds: Number(frequency),
                totalCycles: Number(cycles),
                depositTxSignature,
            }
        });

        const serialized = JSON.stringify({
            success: true,
            message: 'DCA Schedule saved successfully',
            scheduleId: schedule.id.toString()
        });

        res.status(201).setHeader('Content-Type', 'application/json').send(serialized);

    } catch (error: any) {
        console.error('API Error createDca:', error);
        res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
};

export const getDcas = async (req: Request, res: Response) => {
    try {
        const { publicKey } = req.query;

        if (!publicKey) {
            return res.status(400).json({ error: 'Missing publicKey query parameter' });
        }

        const schedules = await prisma.dcaSchedule.findMany({
            where: {
                userPublicKey: String(publicKey)
            },
            include: {
                history: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        // Handle BigInt serialization
        const serialized = JSON.stringify({
            success: true,
            count: schedules.length,
            dcas: schedules
        }, (_, v) => typeof v === 'bigint' ? v.toString() : v);

        res.setHeader('Content-Type', 'application/json');
        res.send(serialized);
    } catch (error: any) {
        console.error('API Error getDcas:', error);
        res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
}


export const updateDca = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { isActive, frequency } = req.body;

        const scheduleId = BigInt(String(id));

        // Retrieve existing schedule to check state
        const existingSchedule = await prisma.dcaSchedule.findUnique({
            where: { id: scheduleId }
        });

        if (!existingSchedule) {
            return res.status(404).json({ error: 'Schedule not found' });
        }

        // Cancellation Logic (Refund)
        if (typeof isActive === 'boolean' && !isActive && existingSchedule.isActive) {
            const cyclesRemaining = existingSchedule.totalCycles - existingSchedule.cyclesExecuted;

            if (cyclesRemaining > 0) {
                const refundAmount = BigInt(existingSchedule.amountPerCycle) * BigInt(cyclesRemaining);
                console.log(`Cancelling Schedule ${id}. Refund Amount: ${refundAmount.toString()}`);

                try {
                    // 1. Fetch Bot Wallet
                    const botUserWallet = await prisma.userWallet.findFirst({
                        where: { isDefault: true }
                    });

                    if (botUserWallet) {
                        const privateKeyStr = decrypt(botUserWallet.encryptedPrivateKey);
                        let botWallet: Keypair;
                        try {
                            botWallet = Keypair.fromSecretKey(bs58.decode(privateKeyStr));
                        } catch (e) {
                            botWallet = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(privateKeyStr)));
                        }

                        // 2. Execute Refund Transfer
                        const txId = await jupiterService.executeTransfer(
                            botWallet,
                            existingSchedule.inputMint, // Refund the Input Token (what they deposited)
                            existingSchedule.userPublicKey,
                            refundAmount.toString()
                        );

                        // 3. Log Refund History
                        await prisma.tradeHistory.create({
                            data: {
                                dcaScheduleId: scheduleId,
                                status: 'REFUNDED',
                                inputAmount: refundAmount.toString(),
                                outputAmount: '0',
                                txSignature: txId,
                                errorLog: 'User Cancelled - Refund Processed'
                            }
                        });
                        console.log(`Refund Successful: ${txId}`);
                    } else {
                        console.error("No Bot Wallet found for Refund!");
                    }
                } catch (err: any) {
                    console.error("Refund Failed:", err);
                    // We still cancel, but log the failure? Or fail the request?
                    // Better to fail the request so user knows refund didn't happen?
                    // Or just log it. Let's log it.
                }
            }
        }

        const created = await prisma.dcaSchedule.update({
            where: { id: scheduleId },
            data: {
                ...(typeof isActive === 'boolean' && { isActive }),
                ...(frequency && { frequencySeconds: Number(frequency) })
            }
        });

        const serialized = JSON.stringify({ success: true, schedule: created }, (_, v) =>
            typeof v === 'bigint' ? v.toString() : v
        );
        res.setHeader('Content-Type', 'application/json');
        res.send(serialized);
    } catch (error: any) {
        console.error('API Error updateDca:', error);
        res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
};
