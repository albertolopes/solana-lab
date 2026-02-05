import { Router } from 'express';
import { getBotWallet } from '../controllers/configController';

const router = Router();

router.get('/bot-wallet', getBotWallet);

export default router;
