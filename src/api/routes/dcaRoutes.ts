import { Router } from 'express';
import { createDca, getDcas, updateDca } from '../controllers/dcaController';

const router = Router();

router.post('/', createDca);
router.get('/', getDcas);
router.patch('/:id', updateDca);

export default router;
