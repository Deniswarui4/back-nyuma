import { Response } from 'express';
import { PrismaClient, BillStatus, UserRole } from '@prisma/client';
import { AuthRequest } from '../types';

const prisma = new PrismaClient();

export const getAllBills = async (req: AuthRequest, res: Response) => {
  try {
    const { status, landlordId } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    let whereClause: any = {};

    // If user is landlord, only show their bills
    if (req.user?.role === UserRole.LANDLORD) {
      whereClause.landlordId = req.user.id;
    } else if (landlordId) {
      whereClause.landlordId = landlordId as string;
    }

    if (status) {
      whereClause.status = status as BillStatus;
    }

    const bills = await prisma.bill.findMany({
      where: whereClause,
      include: {
        meter: {
          select: {
            meterNumber: true,
            plotNumber: true,
            location: true,
          },
        },
        landlord: {
          select: {
            name: true,
            phoneNumber: true,
          },
        },
        reading: {
          select: {
            reading: true,
            previousReading: true,
            readingDate: true,
            technician: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip,
      take: limit,
    });

    const total = await prisma.bill.count({ where: whereClause });

    res.json({
      bills,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get all bills error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getBill = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    let whereClause: any = { id };

    // If user is landlord, only show their bills
    if (req.user?.role === UserRole.LANDLORD) {
      whereClause.landlordId = req.user.id;
    }

    const bill = await prisma.bill.findFirst({
      where: whereClause,
      include: {
        meter: {
          select: {
            meterNumber: true,
            plotNumber: true,
            location: true,
            coordinates: true,
          },
        },
        landlord: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
          },
        },
        reading: {
          select: {
            reading: true,
            previousReading: true,
            readingDate: true,
            technician: {
              select: {
                name: true,
                phoneNumber: true,
              },
            },
          },
        },
      },
    });

    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    res.json({ bill });
  } catch (error) {
    console.error('Get bill error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const markBillAsPaid = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const bill = await prisma.bill.findUnique({
      where: { id },
    });

    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    if (bill.status === BillStatus.PAID) {
      return res.status(400).json({ error: 'Bill is already paid' });
    }

    const updatedBill = await prisma.bill.update({
      where: { id },
      data: {
        status: BillStatus.PAID,
        paidDate: new Date(),
      },
      include: {
        meter: {
          select: {
            meterNumber: true,
            plotNumber: true,
          },
        },
        landlord: {
          select: {
            name: true,
            phoneNumber: true,
          },
        },
      },
    });

    res.json({
      message: 'Bill marked as paid successfully',
      bill: updatedBill,
    });
  } catch (error) {
    console.error('Mark bill as paid error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getBillingSummary = async (req: AuthRequest, res: Response) => {
  try {
    let whereClause: any = {};

    // If user is landlord, only show their data
    if (req.user?.role === UserRole.LANDLORD) {
      whereClause.landlordId = req.user.id;
    }

    const totalBills = await prisma.bill.count({ where: whereClause });
    const paidBills = await prisma.bill.count({
      where: { ...whereClause, status: BillStatus.PAID },
    });
    const pendingBills = await prisma.bill.count({
      where: { ...whereClause, status: BillStatus.PENDING },
    });
    const overdueBills = await prisma.bill.count({
      where: { ...whereClause, status: BillStatus.OVERDUE },
    });

    const totalAmountResult = await prisma.bill.aggregate({
      where: whereClause,
      _sum: {
        totalAmount: true,
      },
    });

    const paidAmountResult = await prisma.bill.aggregate({
      where: { ...whereClause, status: BillStatus.PAID },
      _sum: {
        totalAmount: true,
      },
    });

    const pendingAmountResult = await prisma.bill.aggregate({
      where: { ...whereClause, status: BillStatus.PENDING },
      _sum: {
        totalAmount: true,
      },
    });

    res.json({
      summary: {
        totalBills,
        paidBills,
        pendingBills,
        overdueBills,
        totalAmount: totalAmountResult._sum.totalAmount || 0,
        paidAmount: paidAmountResult._sum.totalAmount || 0,
        pendingAmount: pendingAmountResult._sum.totalAmount || 0,
      },
    });
  } catch (error) {
    console.error('Get billing summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateOverdueBills = async (req: AuthRequest, res: Response) => {
  try {
    // Update bills that are past due date to OVERDUE status
    const now = new Date();
    
    const updatedBills = await prisma.bill.updateMany({
      where: {
        status: BillStatus.PENDING,
        dueDate: {
          lt: now,
        },
      },
      data: {
        status: BillStatus.OVERDUE,
      },
    });

    res.json({
      message: 'Overdue bills updated successfully',
      updatedCount: updatedBills.count,
    });
  } catch (error) {
    console.error('Update overdue bills error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};