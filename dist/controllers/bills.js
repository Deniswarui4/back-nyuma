"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateOverdueBills = exports.getBillingSummary = exports.markBillAsPaid = exports.getBill = exports.getAllBills = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const getAllBills = async (req, res) => {
    try {
        const { status, landlordId } = req.query;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;
        let whereClause = {};
        // If user is landlord, only show their bills
        if (req.user?.role === client_1.UserRole.LANDLORD) {
            whereClause.landlordId = req.user.id;
        }
        else if (landlordId) {
            whereClause.landlordId = landlordId;
        }
        if (status) {
            whereClause.status = status;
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
    }
    catch (error) {
        console.error('Get all bills error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getAllBills = getAllBills;
const getBill = async (req, res) => {
    try {
        const { id } = req.params;
        let whereClause = { id };
        // If user is landlord, only show their bills
        if (req.user?.role === client_1.UserRole.LANDLORD) {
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
    }
    catch (error) {
        console.error('Get bill error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getBill = getBill;
const markBillAsPaid = async (req, res) => {
    try {
        const { id } = req.params;
        const bill = await prisma.bill.findUnique({
            where: { id },
        });
        if (!bill) {
            return res.status(404).json({ error: 'Bill not found' });
        }
        if (bill.status === client_1.BillStatus.PAID) {
            return res.status(400).json({ error: 'Bill is already paid' });
        }
        const updatedBill = await prisma.bill.update({
            where: { id },
            data: {
                status: client_1.BillStatus.PAID,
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
    }
    catch (error) {
        console.error('Mark bill as paid error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.markBillAsPaid = markBillAsPaid;
const getBillingSummary = async (req, res) => {
    try {
        let whereClause = {};
        // If user is landlord, only show their data
        if (req.user?.role === client_1.UserRole.LANDLORD) {
            whereClause.landlordId = req.user.id;
        }
        const totalBills = await prisma.bill.count({ where: whereClause });
        const paidBills = await prisma.bill.count({
            where: { ...whereClause, status: client_1.BillStatus.PAID },
        });
        const pendingBills = await prisma.bill.count({
            where: { ...whereClause, status: client_1.BillStatus.PENDING },
        });
        const overdueBills = await prisma.bill.count({
            where: { ...whereClause, status: client_1.BillStatus.OVERDUE },
        });
        const totalAmountResult = await prisma.bill.aggregate({
            where: whereClause,
            _sum: {
                totalAmount: true,
            },
        });
        const paidAmountResult = await prisma.bill.aggregate({
            where: { ...whereClause, status: client_1.BillStatus.PAID },
            _sum: {
                totalAmount: true,
            },
        });
        const pendingAmountResult = await prisma.bill.aggregate({
            where: { ...whereClause, status: client_1.BillStatus.PENDING },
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
    }
    catch (error) {
        console.error('Get billing summary error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getBillingSummary = getBillingSummary;
const updateOverdueBills = async (req, res) => {
    try {
        // Update bills that are past due date to OVERDUE status
        const now = new Date();
        const updatedBills = await prisma.bill.updateMany({
            where: {
                status: client_1.BillStatus.PENDING,
                dueDate: {
                    lt: now,
                },
            },
            data: {
                status: client_1.BillStatus.OVERDUE,
            },
        });
        res.json({
            message: 'Overdue bills updated successfully',
            updatedCount: updatedBills.count,
        });
    }
    catch (error) {
        console.error('Update overdue bills error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.updateOverdueBills = updateOverdueBills;
//# sourceMappingURL=bills.js.map