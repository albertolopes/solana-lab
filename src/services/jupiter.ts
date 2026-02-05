import { Connection, PublicKey, sendAndConfirmTransaction, Keypair, VersionedTransaction, TransactionMessage, SystemProgram, Transaction, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddress, createTransferInstruction, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { DCA } from '@jup-ag/dca-sdk';
import fetch from 'cross-fetch';
import { CONFIG } from '../config';
import { getWallet } from './wallet';

export class JupiterService {
    private connection: Connection;
    private dca: DCA;

    constructor() {
        this.connection = new Connection(CONFIG.RPC_URL, 'confirmed');
        // Initialize DCA SDK
        this.dca = new DCA(this.connection, CONFIG.NETWORK);
    }

    // Existing DCA Method (On-chain program)
    async createDca(
        inputMint: PublicKey,
        outputMint: PublicKey,
        amountPerCycle: bigint,
        cycleFrequency: bigint,
        cycleCount: bigint,
        minOutAmountPerCycle: bigint = BigInt(0),
        maxOutAmountPerCycle: bigint = BigInt(0),
        startAt: bigint = BigInt(0),
        userWallet?: Keypair
    ) {
        // ... (Keep existing implementation if needed, or deprecate)
        const wallet = userWallet || getWallet();
        const inAmount = amountPerCycle * cycleCount;

        console.log(`Setting up On-Chain DCA: ...`);
        // Simply wrapping the existing logic
        const { tx } = await this.dca.createDcaV2({
            payer: wallet.publicKey,
            user: wallet.publicKey,
            inAmount,
            inAmountPerCycle: amountPerCycle,
            cycleSecondsApart: cycleFrequency,
            inputMint: inputMint,
            outputMint: outputMint,
            minOutAmountPerCycle,
            maxOutAmountPerCycle,
            startAt: startAt === BigInt(0) ? null : startAt,
        });
        return await sendAndConfirmTransaction(this.connection, tx, [wallet]);
    }

    async getDcaAccounts() {
        const wallet = getWallet();
        return await this.dca.getCurrentByUser(wallet.publicKey);
    }

    // NEW: Execute Swap (Off-chain scheduler)
    async executeSwap(
        wallet: Keypair,
        inputMint: string,
        outputMint: string,
        amount: string // Parsed amount (in smallest unit, e.g. lamports)
    ) {
        try {
            // 1. Get Quote
            const quoteUrl = `https://quote-api.jup.ag/v6/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amount}&slippageBps=50`;
            const quoteResponse = await fetch(quoteUrl);
            const quoteResult = await quoteResponse.json();

            if (!quoteResult || quoteResult.error) {
                throw new Error(`Jupiter Quote Error: ${quoteResult.error || 'Unknown'}`);
            }

            // 2. Get Swap Transaction
            const swapResponse = await fetch('https://quote-api.jup.ag/v6/swap', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    quoteResponse: quoteResult,
                    userPublicKey: wallet.publicKey.toString(),
                    wrapAndUnwrapSol: true,
                })
            });

            const swapResult = await swapResponse.json();
            if (!swapResult || swapResult.error) {
                throw new Error(`Jupiter Swap Error: ${swapResult.error || 'Unknown'}`);
            }

            // 3. Deserialize and Sign
            const swapTransactionBuf = Buffer.from(swapResult.swapTransaction, 'base64');
            const transaction = VersionedTransaction.deserialize(swapTransactionBuf);

            // Sign the transaction
            transaction.sign([wallet]);

            // 4. Send
            const rawTransaction = transaction.serialize();
            const txid = await this.connection.sendRawTransaction(rawTransaction, {
                skipPreflight: true,
                maxRetries: 2
            });

            await this.connection.confirmTransaction(txid);

            console.log(`Swap Executed! TX: ${txid}`);
            return txid;

        } catch (error) {
            console.error('Execute Swap Error:', error);
            throw error;
        }
    }

    // NEW: Execute Transfer (Bot -> User)
    async executeTransfer(
        wallet: Keypair,
        mint: string,
        destination: string, // User Public Key
        amount: string // Parsed amount
    ) {
        try {
            const destPubkey = new PublicKey(destination);
            const mintPubkey = new PublicKey(mint);
            const isSol = mint === 'So11111111111111111111111111111111111111112';

            const transaction = new Transaction();

            if (isSol) {
                transaction.add(
                    SystemProgram.transfer({
                        fromPubkey: wallet.publicKey,
                        toPubkey: destPubkey,
                        lamports: BigInt(amount),
                    })
                );
            } else {
                // SPL Token Transfer
                const sourceAta = await getAssociatedTokenAddress(mintPubkey, wallet.publicKey);
                const destAta = await getAssociatedTokenAddress(mintPubkey, destPubkey);

                // Note: We assume Dest ATA exists or we might fail. 
                // For a robust bot, we should check and add creation instruction.
                // kept simple for MVP. 

                transaction.add(
                    createTransferInstruction(
                        sourceAta,
                        destAta,
                        wallet.publicKey,
                        BigInt(amount)
                    )
                );
            }

            const signature = await sendAndConfirmTransaction(this.connection, transaction, [wallet]);
            console.log(`Transfer Executed! TX: ${signature}`);
            return signature;

        } catch (error) {
            console.error('Execute Transfer Error:', error);
            throw error;
        }
    }
}
