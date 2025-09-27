import { Router } from 'express';
import { authenticate, adminOnly } from '../middlewares/auth';
import { getKwhRate, updateKwhRate, updateKwhRateValidation } from '../controllers/settings';

const router = Router();

router.use(authenticate);

router.get('/kwh-rate', adminOnly, getKwhRate);
router.put('/kwh-rate', adminOnly, updateKwhRateValidation, updateKwhRate);

export default router;


