import type { Cluster } from '@solana/web3.js';

export const NETWORK: Cluster = 'devnet';
export const RPC_URL = import.meta.env.VITE_RPC_URL || 'https://api.devnet.solana.com';
