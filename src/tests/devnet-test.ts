import { Connection, Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { JupiterService } from '../services/jupiter';
import { TOKENS } from '../utils/constants';
import { CONFIG } from '../config';

async function testDevnet() {
    console.log('--- Starting Devnet Integration Test ---');

    // We check env var directly or config if properly reloaded, but config is static.
    // So we just warn or assume the runner set it.
    if (CONFIG.NETWORK !== 'devnet') {
        console.warn('WARNING: CONFIG.NETWORK is not devnet. Ensure you are running with NETWORK=devnet.');
        // We continue, because maybe the user wants to test on mainnet with a generated wallet (risky but allowed if funded)
    }

    const connection = new Connection(CONFIG.RPC_URL, 'confirmed');

    // 1. Generate ephemeral wallet
    const testWallet = Keypair.generate();
    console.log(`Generated Test Wallet: ${testWallet.publicKey.toBase58()}`);
    // console.log(`Private Key: [${testWallet.secretKey.toString()}]`);

    // 2. Airdrop
    console.log('Requesting Airdrop...');
    try {
        const signature = await connection.requestAirdrop(testWallet.publicKey, 1 * LAMPORTS_PER_SOL);
        const latestBlockhash = await connection.getLatestBlockhash();
        await connection.confirmTransaction({
            signature,
            blockhash: latestBlockhash.blockhash,
            lastValidBlockHeight: latestBlockhash.lastValidBlockHeight
        });
        console.log('Airdrop confirmed!');
    } catch (e) {
        console.error('Airdrop failed. Devnet faucet might be rate limited or down.');
        console.error(e);
        process.exit(1);
    }

    // 3. Create DCA
    // SOL -> USDC (Devnet)
    const jupiter = new JupiterService();

    console.log('Creating DCA Order...');
    try {
        const amountPerCycle = BigInt(10_000_000); // 0.01 SOL (10^7 lamports)
        const frequency = BigInt(60);
        const cycles = BigInt(2);

        // Uses the injected testWallet
        await jupiter.createDca(
            TOKENS.SOL,
            TOKENS.USDC,
            amountPerCycle,
            frequency,
            cycles,
            BigInt(0),
            BigInt(0),
            BigInt(0),
            testWallet
        );

        console.log('SUCCESS: DCA created on Devnet!');
    } catch (error) {
        console.error('FAILED to create DCA:', error);
        process.exit(1);
    }
}

testDevnet();
