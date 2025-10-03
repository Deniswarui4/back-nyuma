import { Router } from 'express';
import multer from 'multer';
import type { Request, Response, NextFunction } from 'express';
import { authenticate, technicianOrAdmin } from '../middlewares/auth';
import {
  createReading,
  createReadingValidation,
  createPreviousReading,
  createPreviousReadingValidation,
  getReadings,
  getReading,
  updateReading,
  deleteReading,
} from '../controllers/readings';

const router = Router();

// Multer config
// Use memory storage; we'll process and write optimized images in controller
const storage = multer.memoryStorage();
const fileFilter: multer.Options['fileFilter'] = (req, file, cb) => {
  if (/^image\/(jpeg|png|jpg|webp|heic|heif)$/.test(file.mimetype)) cb(null, true);
  else cb(new Error('Only JPEG, PNG, WEBP, or HEIC images are allowed'));
};
const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// All routes require authentication
router.use(authenticate);

// Routes accessible by all authenticated users
router.get('/', getReadings);
router.get('/:id', getReading);

// Technician and Admin routes
router.post(
  '/',
  technicianOrAdmin,
  (req: Request, res: Response, next: NextFunction) => {
    upload.single('photo')(req, res, (err: any) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'Invalid file upload' });
      }
      next();
    });
  },
  createReadingValidation,
  createReading
);

// Endpoint for adding previous/historical readings
router.post(
  '/previous',
  technicianOrAdmin,
  createPreviousReadingValidation,
  createPreviousReading
);

// Update reading (Technicians can edit their own, Admins can edit any)
router.put('/:id', technicianOrAdmin, updateReading);

// Delete reading (Admin only)
router.delete('/:id', technicianOrAdmin, deleteReading);

export default router;