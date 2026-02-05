import { Keypair } from '@solana/web3.js';
import bs58 from 'bs58';
import { CONFIG } from '../config';

export const getWallet = (): Keypair => {
    if (!CONFIG.PRIVATE_KEY) {
        throw new Error('Private key is missing in configuration');
    }

    try {
        // Try decoding as base58 (standard for Phantom export)
        const secretKey = bs58.decode(CONFIG.PRIVATE_KEY);
        return Keypair.fromSecretKey(secretKey);
    } catch (error) {
        try {
            // Fallback: Try parsing as JSON array (sometimes used in other wallets)
            const secretKey = Uint8Array.from(JSON.parse(CONFIG.PRIVATE_KEY));
            return Keypair.fromSecretKey(secretKey);
        } catch (innerError) {
            throw new Error('Invalid private key format. Must be base58 string or JSON array.');
        }
    }
};
