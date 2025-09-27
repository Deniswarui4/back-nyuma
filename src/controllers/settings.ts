import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { comparePassword } from '../utils/auth';
import { AuthRequest } from '../types';
import { body, validationResult } from 'express-validator';

const prisma = new PrismaClient();

export const getKwhRate = async (req: Request, res: Response) => {
  try {
    const setting = await prisma.systemSettings.findUnique({ where: { key: 'kwh_rate' } });
    const value = setting?.value ?? '25.0';
    res.json({ key: 'kwh_rate', value });
  } catch (err) {
    console.error('Get KWh rate error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateKwhRateValidation = [
  body('value').toFloat().isFloat({ min: 0 }).withMessage('Rate must be a positive number'),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

export const updateKwhRate = async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const valueNumber = typeof req.body.value === 'number' ? req.body.value : parseFloat(String(req.body.value));
    if (Number.isNaN(valueNumber)) {
      return res.status(400).json({ error: 'Rate must be a number' });
    }

    // Verify admin password
    const currentUser = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!currentUser) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const isValid = await comparePassword(String(req.body.password), currentUser.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    const setting = await prisma.systemSettings.upsert({
      where: { key: 'kwh_rate' },
      update: { value: valueNumber.toString() },
      create: { key: 'kwh_rate', value: valueNumber.toString(), description: 'Default rate per KWh in Kenyan Shillings' },
    });

    res.json({ message: 'KWh rate updated', key: setting.key, value: setting.value });
  } catch (err) {
    console.error('Update KWh rate error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};


