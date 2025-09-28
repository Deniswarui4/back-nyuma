"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateMeter = exports.getMeter = exports.getAllMeters = exports.createMeter = exports.createMeterValidation = void 0;
const client_1 = require("@prisma/client");
const express_validator_1 = require("express-validator");
const prisma = new client_1.PrismaClient();
exports.createMeterValidation = [
    (0, express_validator_1.body)('meterNumber').notEmpty().withMessage('Meter number is required'),
    (0, express_validator_1.body)('plotNumber').notEmpty().withMessage('Plot number is required'),
    (0, express_validator_1.body)('landlordId').notEmpty().withMessage('Landlord ID is required'),
    (0, express_validator_1.body)('coordinates').optional().isString(),
    (0, express_validator_1.body)('location').optional().isString(),
];
const createMeter = async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { meterNumber, plotNumber, landlordId, coordinates, location } = req.body;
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
                role: client_1.UserRole.LANDLORD,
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
    }
    catch (error) {
        console.error('Create meter error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createMeter = createMeter;
const getAllMeters = async (req, res, next) => {
    try {
        const { landlordId } = req.query;
        let whereClause = { isActive: true };
        // If user is landlord, only show their meters
        if (req.user?.role === client_1.UserRole.LANDLORD) {
            whereClause.landlordId = req.user.id;
        }
        else if (landlordId) {
            whereClause.landlordId = landlordId;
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
    }
    catch (error) {
        next(error);
    }
};
exports.getAllMeters = getAllMeters;
const getMeter = async (req, res) => {
    try {
        const { id } = req.params;
        let whereClause = { id, isActive: true };
        // If user is landlord, only show their meters
        if (req.user?.role === client_1.UserRole.LANDLORD) {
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
    }
    catch (error) {
        console.error('Get meter error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getMeter = getMeter;
const updateMeter = async (req, res) => {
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
    }
    catch (error) {
        console.error('Update meter error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.updateMeter = updateMeter;
//# sourceMappingURL=meters.js.map