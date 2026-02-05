import { PublicKey } from '@solana/web3.js';
import { Network } from '@jup-ag/dca-sdk';
import { CONFIG } from '../config';

const MAINNET_TOKENS = {
    USDC: new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'),
    SOL: new PublicKey('So11111111111111111111111111111111111111112'),
};

const DEVNET_TOKENS = {
    USDC: new PublicKey('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'), // Devnet USDC
    SOL: new PublicKey('So11111111111111111111111111111111111111112'),
};

export const TOKENS = CONFIG.NETWORK === Network.DEVNET ? DEVNET_TOKENS : MAINNET_TOKENS;
