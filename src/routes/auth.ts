import { Router } from 'express';
import { authenticate, adminOnly } from '../middlewares/auth';
import {
  login,
  loginValidation,
  createUser,
  createUserValidation,
  getProfile,
  getAllUsers,
  resetUserPassword,
  updateUser,
  deleteUser,
} from '../controllers/auth';

const router = Router();

// Public routes
router.post('/login', loginValidation, login);

// Protected routes (require authentication)
router.get('/profile', authenticate, getProfile);

// Admin only routes
router.post('/users', authenticate, adminOnly, createUserValidation, createUser);
router.get('/users', authenticate, adminOnly, getAllUsers);
router.post('/users/:userId/reset-password', authenticate, adminOnly, resetUserPassword);
router.put('/users/:userId', authenticate, adminOnly, updateUser);
router.delete('/users/:userId', authenticate, adminOnly, deleteUser);

export default router;