import { Router } from 'express';
import { authenticate, adminOnly } from '../middlewares/auth';
import {
  getAllBills,
  getBill,
  markBillAsPaid,
  getBillingSummary,
  updateOverdueBills,
} from '../controllers/bills';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Routes accessible by all authenticated users
router.get('/', getAllBills);
router.get('/summary', getBillingSummary);
router.get('/:id', getBill);

// Admin only routes
router.patch('/:id/pay', adminOnly, markBillAsPaid);
router.post('/update-overdue', adminOnly, updateOverdueBills);

export default router;