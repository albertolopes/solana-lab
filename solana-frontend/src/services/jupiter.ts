import { Connection, PublicKey } from '@solana/web3.js';
import { DCA, Network } from '@jup-ag/dca-sdk';
import { NETWORK, RPC_URL } from '../utils/constants';

interface WalletContextState {
    publicKey: PublicKey | null;
    signTransaction: (transaction: any) => Promise<any>;
    sendTransaction: (transaction: any, connection: Connection) => Promise<string>;
}

export class JupiterService {
    private connection: Connection;
    private dca: DCA;

    constructor() {
        this.connection = new Connection(RPC_URL, 'confirmed');
        this.dca = new DCA(this.connection, NETWORK === 'devnet' ? Network.DEVNET : Network.MAINNET);
    }

    async createDca(
        wallet: WalletContextState,
        inputMint: PublicKey,
        outputMint: PublicKey,
        amountPerCycle: bigint,
        cycleFrequency: bigint,
        cycleCount: bigint,
        minOutAmountPerCycle: bigint = BigInt(0),
        maxOutAmountPerCycle: bigint = BigInt(0),
        startAt: bigint = BigInt(0)
    ) {
        if (!wallet.publicKey) throw new Error('Wallet not connected');

        const inAmount = amountPerCycle * cycleCount;

        console.log(`Setting up DCA: 
      Input: ${inputMint.toBase58()}
      Output: ${outputMint.toBase58()}
      Amount Total: ${inAmount.toString()} (Per Cycle: ${amountPerCycle.toString()})
      Frequency: ${cycleFrequency.toString()} seconds
      Cycles: ${cycleCount.toString()}
      Wallet: ${wallet.publicKey.toBase58()}
    `);

        try {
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

            const txId = await wallet.sendTransaction(tx, this.connection);

            console.log('DCA Created successfully!');
            console.log('Transaction Signature:', txId);
            return txId;
        } catch (error) {
            console.error('Error creating DCA:', error);
            throw error;
        }
    }

    async getDcaAccounts(userPublicKey: PublicKey) {
        return await this.dca.getCurrentByUser(userPublicKey);
    }
}

export const jupiterService = new JupiterService();
