import { Router } from 'express';
import { authenticate, adminOnly } from '../middlewares/auth';
import {
  createMeter,
  createMeterValidation,
  getAllMeters,
  getMeter,
  updateMeter,
} from '../controllers/meters';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Routes accessible by all authenticated users
router.get('/', getAllMeters);
router.get('/:id', getMeter);

// Admin only routes
router.post('/', adminOnly, createMeterValidation, createMeter);
router.put('/:id', adminOnly, updateMeter);

export default router;