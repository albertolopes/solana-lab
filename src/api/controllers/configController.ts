import { Request, Response } from 'express';
import { prisma } from '../../config/db';

export const getBotWallet = async (req: Request, res: Response) => {
    try {
        const botWallet = await prisma.userWallet.findFirst({
            where: { isDefault: true }
        });

        if (!botWallet) {
            return res.status(404).json({ error: 'Bot wallet not configured' });
        }

        res.json({
            publicKey: botWallet.publicKey,
            label: botWallet.label
        });
    } catch (error: any) {
        console.error('API Error getBotWallet:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
