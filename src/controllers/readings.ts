import { Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { PrismaClient, BillStatus } from '@prisma/client';
import { body, validationResult } from 'express-validator';
import { AuthRequest, MeterReadingData } from '../types';
import { calculateBill, generateBillNumber } from '../utils/billing';

const prisma = new PrismaClient();

export const createReadingValidation = [
  body('meterId').notEmpty().withMessage('Meter ID is required'),
  body('reading').toFloat().isFloat({ min: 0 }).withMessage('Reading must be a positive number'),
];

export const createPreviousReadingValidation = [
  body('meterId')
    .notEmpty().withMessage('Meter ID is required')
    .isString().withMessage('Meter ID must be a string'),
  body('reading')
    .notEmpty().withMessage('Reading is required')
    .isNumeric().withMessage('Reading must be a number')
    .toFloat()
    .isFloat({ min: 0 }).withMessage('Reading must be a positive number'),
  body('readingDate')
    .notEmpty().withMessage('Reading date is required')
    .isISO8601().withMessage('Reading date must be a valid date in ISO format'),
  body('previousReading')
    .optional()
    .isNumeric().withMessage('Previous reading must be a number')
    .toFloat()
    .isFloat({ min: 0 }).withMessage('Previous reading must be a positive number')
];

export const createReading = async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { meterId, reading }: MeterReadingData = req.body;
    const readingValue: number = typeof reading === 'number' ? reading : parseFloat(String(reading));
    if (Number.isNaN(readingValue)) {
      return res.status(400).json({ error: 'Reading must be a number' });
    }

    const file = (req as any).file as Express.Multer.File | undefined;

    // Verify meter exists
    const meter = await prisma.meter.findUnique({
      where: { id: meterId },
      include: {
        readings: {
          take: 1,
          orderBy: {
            readingDate: 'desc',
          },
        },
      },
    });

    if (!meter) {
      return res.status(404).json({ error: 'Meter not found' });
    }

    const previousReading = meter.readings[0];
    const previousReadingValue = previousReading?.reading || 0;

    // Validate that new reading is not less than previous reading
    if (readingValue < previousReadingValue) {
      return res.status(400).json({ 
        error: `Reading cannot be less than previous reading (${previousReadingValue})` 
      });
    }

    const unitsConsumed = readingValue - previousReadingValue;

    let photoRelativePath: string | null = null;
    if (file) {
      const optimizedDir = path.join('/tmp', 'uploads');
      if (!fs.existsSync(optimizedDir)) {
        fs.mkdirSync(optimizedDir, { recursive: true });
      }
      const filenameBase = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const outputFilename = `${filenameBase}.webp`;
      const outputPathAbs = path.join(optimizedDir, outputFilename);
      await sharp(file.buffer)
        .rotate()
        .resize({ width: 1280, withoutEnlargement: true })
        .webp({ quality: 78 })
        .toFile(outputPathAbs);
      photoRelativePath = path.posix.join('uploads', outputFilename);
    }

    const meterReading = await prisma.meterReading.create({
      data: {
        meterId,
        reading: readingValue,
        previousReading: previousReadingValue,
        unitsConsumed,
        technicianId: req.user!.id,
        photoPath: photoRelativePath,
      },
      include: {
        meter: {
          include: {
            landlord: true,
          },
        },
        technician: {
          select: {
            name: true,
            phoneNumber: true,
          },
        },
      },
    });

    // Get current KWh rate
    const kwhRateSetting = await prisma.systemSettings.findUnique({
      where: { key: 'kwh_rate' },
    });
    const currentRate = parseFloat(kwhRateSetting?.value || '25.0');

    // Calculate bill if there's consumption
    let bill = null;
    if (unitsConsumed > 0) {
      const billCalculation = calculateBill(readingValue, previousReadingValue, currentRate);
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 30); // 30 days from now

      bill = await prisma.bill.create({
        data: {
          billNumber: generateBillNumber(),
          meterId,
          landlordId: meter.landlordId,
          readingId: meterReading.id,
          unitsConsumed: billCalculation.unitsConsumed,
          ratePerUnit: billCalculation.ratePerUnit,
          totalAmount: billCalculation.totalAmount,
          dueDate,
          status: BillStatus.PENDING,
        },
      });
    }

    res.status(201).json({
      message: 'Meter reading recorded successfully',
      reading: meterReading,
      bill: bill ? {
        id: bill.id,
        billNumber: bill.billNumber,
        unitsConsumed: bill.unitsConsumed,
        totalAmount: bill.totalAmount,
        dueDate: bill.dueDate,
      } : null,
    });
  } catch (error) {
    console.error('Create reading error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getReadings = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { meterId } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    let whereClause: any = {};

    if (meterId) {
      whereClause.meterId = meterId as string;
    }

    const readings = await prisma.meterReading.findMany({
      where: whereClause,
      select: {
        id: true,
        reading: true,
        previousReading: true,
        unitsConsumed: true,
        readingDate: true,
        isHistorical: true,
        createdAt: true,
        updatedAt: true,
        photoPath: true,
        meter: {
          include: {
            landlord: true
          }
        },
        technician: true
      },
      orderBy: {
        readingDate: 'desc',
      },
      skip,
      take: limit,
    });

    const total = await prisma.meterReading.count({ where: whereClause });

    const readingsWithHandledNulls = readings.map(reading => ({
      ...reading,
      photoPath: reading.photoPath || ''
    }));

    res.json({
      data: readingsWithHandledNulls,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createPreviousReading = async (req: AuthRequest, res: Response) => {
  try {
    // Validation has already been handled by middleware
    const { meterId, reading, readingDate, previousReading } = req.body;
    
    // Values are already validated and converted to numbers by the middleware
    const readingValue = Number(reading);
    let previousReadingValue = previousReading !== undefined ? Number(previousReading) : undefined;

    // Verify meter exists
    const meter = await prisma.meter.findUnique({
      where: { id: meterId },
      include: {
        landlord: true,
      },
    });

    if (!meter) {
      return res.status(404).json({ error: 'Meter not found' });
    }

    // If previousReading is not provided, try to get the most recent reading before the specified date
    if (previousReadingValue === undefined) {
      const previousReadings = await prisma.meterReading.findMany({
        where: {
          meterId,
          readingDate: {
            lt: new Date(readingDate)
          },
          // Only consider non-historical readings when auto-calculating previous reading
          isHistorical: false
        },
        orderBy: {
          readingDate: 'desc',
        },
        take: 1
      });
      
      if (previousReadings.length > 0) {
        previousReadingValue = previousReadings[0].reading;
        
        // Validate that the new reading is not less than the previous reading
        if (readingValue < previousReadingValue) {
          return res.status(400).json({ 
            error: `New reading (${readingValue}) cannot be less than the previous reading (${previousReadingValue})` 
          });
        }
      } else {
        // If no previous readings found, set to 0
        previousReadingValue = 0;
      }
    }

    const unitsConsumed = readingValue - (previousReadingValue || 0);

    // Create the reading
    const meterReading = await prisma.meterReading.create({
      data: {
        meterId,
        reading: readingValue,
        readingDate: new Date(readingDate),
        previousReading: previousReadingValue,
        unitsConsumed: Math.max(0, unitsConsumed), // Ensure non-negative
        technicianId: req.user!.id,
        isHistorical: true, // Mark as historical/backdated reading
        photoPath: null, // Historical readings don't have photos
      },
      include: {
        meter: {
          include: {
            landlord: true,
          },
        },
        technician: {
          select: {
            name: true,
            phoneNumber: true,
          },
        },
      },
    });

    res.status(201).json({
      message: 'Previous meter reading recorded successfully',
      reading: meterReading,
    });
  } catch (error) {
    console.error('Create previous reading error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getReading = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const reading = await prisma.meterReading.findUnique({
      where: { id },
      include: {
        meter: {
          select: {
            meterNumber: true,
            plotNumber: true,
            coordinates: true,
            location: true,
            landlord: {
              select: {
                id: true,
                name: true,
                phoneNumber: true,
              },
            },
          },
        },
        technician: {
          select: {
            name: true,
            phoneNumber: true,
          },
        },
        bills: true,
      },
    });

    if (!reading) {
      return res.status(404).json({ error: 'Reading not found' });
    }

    res.json({ reading });
  } catch (error) {
    console.error('Get reading error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateReading = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { reading: newReading, readingDate } = req.body;

    if (!newReading || !readingDate) {
      return res.status(400).json({ error: 'Reading value and date are required' });
    }

    const readingValue = parseFloat(newReading);
    if (isNaN(readingValue) || readingValue < 0) {
      return res.status(400).json({ error: 'Reading must be a valid positive number' });
    }

    // Check if reading exists
    const existingReading = await prisma.meterReading.findUnique({
      where: { id },
      include: {
        meter: true,
        technician: true,
      },
    });

    if (!existingReading) {
      return res.status(404).json({ error: 'Reading not found' });
    }

    // Check permissions: Admin can edit any reading, Technician can only edit their own
    if (req.user?.role !== 'ADMIN' && existingReading.technicianId !== req.user?.id) {
      return res.status(403).json({ error: 'You can only edit your own readings' });
    }

    // Update the reading
    const updatedReading = await prisma.meterReading.update({
      where: { id },
      data: {
        reading: readingValue,
        readingDate: new Date(readingDate),
        // Recalculate units consumed if needed
        unitsConsumed: readingValue - (existingReading.previousReading || 0),
      },
      include: {
        meter: {
          include: {
            landlord: true,
          },
        },
        technician: {
          select: {
            name: true,
            phoneNumber: true,
          },
        },
      },
    });

    res.json({
      message: 'Reading updated successfully',
      reading: updatedReading,
    });
  } catch (error) {
    console.error('Update reading error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteReading = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Check if reading exists
    const existingReading = await prisma.meterReading.findUnique({
      where: { id },
      include: {
        bills: true,
      },
    });

    if (!existingReading) {
      return res.status(404).json({ error: 'Reading not found' });
    }

    // Only admins can delete readings
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only administrators can delete readings' });
    }

    // Delete associated bills first (if any)
    if (existingReading.bills && existingReading.bills.length > 0) {
      await prisma.bill.deleteMany({
        where: { readingId: id },
      });
    }

    // Delete the reading
    await prisma.meterReading.delete({
      where: { id },
    });

    res.json({ message: 'Reading deleted successfully' });
  } catch (error) {
    console.error('Delete reading error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};