import { Request, Response } from 'express';
import { prisma } from '../../config/db';

export const getTokens = async (req: Request, res: Response) => {
    try {
        const tokens = await prisma.token.findMany({
            orderBy: {
                symbol: 'asc'
            }
        });

        // Handle BigInt serialization
        const serialized = JSON.stringify(tokens, (_, v) =>
            typeof v === 'bigint' ? v.toString() : v
        );

        res.setHeader('Content-Type', 'application/json');
        res.send(serialized);
    } catch (error: any) {
        console.error('API Error getTokens:', error);
        res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
};
