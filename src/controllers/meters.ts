import { Response, NextFunction } from 'express';
import { PrismaClient, UserRole } from '@prisma/client';
import { body, validationResult } from 'express-validator';
import { AuthRequest, MeterData } from '../types';

const prisma = new PrismaClient();

export const createMeterValidation = [
  body('meterNumber').notEmpty().withMessage('Meter number is required'),
  body('plotNumber').notEmpty().withMessage('Plot number is required'),
  body('landlordId').notEmpty().withMessage('Landlord ID is required'),
  body('coordinates').optional().isString(),
  body('location').optional().isString(),
];

export const createMeter = async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { meterNumber, plotNumber, landlordId, coordinates, location }: MeterData = req.body;

    // Check if meter number already exists
    const existingMeter = await prisma.meter.findUnique({
      where: { meterNumber },
    });

    if (existingMeter) {
      return res.status(400).json({ error: 'Meter number already exists' });
    }

    // Verify landlord exists and has LANDLORD role
    const landlord = await prisma.user.findFirst({
      where: {
        id: landlordId,
        role: UserRole.LANDLORD,
      },
    });

    if (!landlord) {
      return res.status(400).json({ error: 'Invalid landlord ID' });
    }

    const meter = await prisma.meter.create({
      data: {
        meterNumber,
        plotNumber,
        landlordId,
        coordinates,
        location,
      },
      include: {
        landlord: {
          select: {
            id: true,
            phoneNumber: true,
            name: true,
          },
        },
      },
    });

    res.status(201).json({
      message: 'Meter created successfully',
      meter,
    });
  } catch (error) {
    console.error('Create meter error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};



export const getAllMeters = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { landlordId } = req.query;
    
    let whereClause: any = { isActive: true };
    
    // If user is landlord, only show their meters
    if (req.user?.role === UserRole.LANDLORD) {
      whereClause.landlordId = req.user.id;
    } else if (landlordId) {
      whereClause.landlordId = landlordId as string;
    }

    const meters = await prisma.meter.findMany({
      where: whereClause,
      select: {
        id: true,
        meterNumber: true,
        plotNumber: true,
        coordinates: true,
        location: true,
        isActive: true,
        createdAt: true,
        landlord: {
          select: {
            id: true,
            phoneNumber: true,
            name: true,
          },
        },
        _count: {
          select: {
            readings: true,
            bills: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json({ meters });
  } catch (error) {
    next(error);
  }
};

export const getMeter = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    let whereClause: any = { id, isActive: true };
    
    // If user is landlord, only show their meters
    if (req.user?.role === UserRole.LANDLORD) {
      whereClause.landlordId = req.user.id;
    }

    const meter = await prisma.meter.findFirst({
      where: whereClause,
      include: {
        landlord: {
          select: {
            id: true,
            phoneNumber: true,
            name: true,
          },
        },
        readings: {
          take: 10,
          orderBy: {
            readingDate: 'desc',
          },
          include: {
            technician: {
              select: {
                name: true,
                phoneNumber: true,
              },
            },
          },
        },
        bills: {
          take: 5,
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!meter) {
      return res.status(404).json({ error: 'Meter not found' });
    }

    res.json({ meter });
  } catch (error) {
    console.error('Get meter error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateMeter = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { plotNumber, coordinates, location, isActive } = req.body;

    const meter = await prisma.meter.findUnique({
      where: { id },
    });

    if (!meter) {
      return res.status(404).json({ error: 'Meter not found' });
    }

    const updatedMeter = await prisma.meter.update({
      where: { id },
      data: {
        plotNumber: plotNumber || meter.plotNumber,
        coordinates: coordinates !== undefined ? coordinates : meter.coordinates,
        location: location !== undefined ? location : meter.location,
        isActive: isActive !== undefined ? isActive : meter.isActive,
      },
      include: {
        landlord: {
          select: {
            id: true,
            phoneNumber: true,
            name: true,
          },
        },
      },
    });

    res.json({
      message: 'Meter updated successfully',
      meter: updatedMeter,
    });
  } catch (error) {
    console.error('Update meter error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};