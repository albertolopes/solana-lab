import dotenv from 'dotenv';
import path from 'path';
import { Cluster } from '@solana/web3.js';
import { Network } from '@jup-ag/dca-sdk';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const CONFIG = {
    RPC_URL: process.env.RPC_URL || 'https://api.mainnet-beta.solana.com',
    PRIVATE_KEY: process.env.PRIVATE_KEY || '',
    NETWORK: (process.env.NETWORK as Network) || Network.MAINNET,
    CLUSTER: (process.env.NETWORK === 'devnet' ? 'devnet' : 'mainnet-beta') as Cluster,
};

if (!CONFIG.PRIVATE_KEY) {
    console.warn('WARNING: PRIVATE_KEY is not set in .env file.');
}
