"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getReading = exports.createPreviousReading = exports.getReadings = exports.createReading = exports.createPreviousReadingValidation = exports.createReadingValidation = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const sharp_1 = __importDefault(require("sharp"));
const client_1 = require("@prisma/client");
const express_validator_1 = require("express-validator");
const billing_1 = require("../utils/billing");
const prisma = new client_1.PrismaClient();
exports.createReadingValidation = [
    (0, express_validator_1.body)('meterId').notEmpty().withMessage('Meter ID is required'),
    (0, express_validator_1.body)('reading').toFloat().isFloat({ min: 0 }).withMessage('Reading must be a positive number'),
];
exports.createPreviousReadingValidation = [
    (0, express_validator_1.body)('meterId')
        .notEmpty().withMessage('Meter ID is required')
        .isString().withMessage('Meter ID must be a string'),
    (0, express_validator_1.body)('reading')
        .notEmpty().withMessage('Reading is required')
        .isNumeric().withMessage('Reading must be a number')
        .toFloat()
        .isFloat({ min: 0 }).withMessage('Reading must be a positive number'),
    (0, express_validator_1.body)('readingDate')
        .notEmpty().withMessage('Reading date is required')
        .isISO8601().withMessage('Reading date must be a valid date in ISO format'),
    (0, express_validator_1.body)('previousReading')
        .optional()
        .isNumeric().withMessage('Previous reading must be a number')
        .toFloat()
        .isFloat({ min: 0 }).withMessage('Previous reading must be a positive number')
];
const createReading = async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { meterId, reading } = req.body;
        const readingValue = typeof reading === 'number' ? reading : parseFloat(String(reading));
        if (Number.isNaN(readingValue)) {
            return res.status(400).json({ error: 'Reading must be a number' });
        }
        // Ensure photo file was uploaded
        const file = req.file;
        if (!file) {
            return res.status(400).json({ error: 'Reading photo is required' });
        }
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
        // Create the reading
        // Optimize image: resize and convert to WebP
        // For serverless environments, write to the /tmp directory
        const optimizedDir = path_1.default.join('/tmp', 'uploads');
        if (!fs_1.default.existsSync(optimizedDir)) {
            fs_1.default.mkdirSync(optimizedDir, { recursive: true });
        }
        const filenameBase = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const outputFilename = `${filenameBase}.webp`;
        const outputPathAbs = path_1.default.join(optimizedDir, outputFilename);
        await (0, sharp_1.default)(file.buffer)
            .rotate()
            .resize({ width: 1280, withoutEnlargement: true })
            .webp({ quality: 78 })
            .toFile(outputPathAbs);
        const photoRelativePath = path_1.default.posix.join('uploads', outputFilename);
        const meterReading = await prisma.meterReading.create({
            data: {
                meterId,
                reading: readingValue,
                previousReading: previousReadingValue,
                unitsConsumed,
                technicianId: req.user.id,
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
            const billCalculation = (0, billing_1.calculateBill)(readingValue, previousReadingValue, currentRate);
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + 30); // 30 days from now
            bill = await prisma.bill.create({
                data: {
                    billNumber: (0, billing_1.generateBillNumber)(),
                    meterId,
                    landlordId: meter.landlordId,
                    readingId: meterReading.id,
                    unitsConsumed: billCalculation.unitsConsumed,
                    ratePerUnit: billCalculation.ratePerUnit,
                    totalAmount: billCalculation.totalAmount,
                    dueDate,
                    status: client_1.BillStatus.PENDING,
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
    }
    catch (error) {
        console.error('Create reading error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createReading = createReading;
const getReadings = async (req, res, next) => {
    try {
        const { meterId } = req.query;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;
        let whereClause = {};
        if (meterId) {
            whereClause.meterId = meterId;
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
    }
    catch (error) {
        next(error);
    }
};
exports.getReadings = getReadings;
const createPreviousReading = async (req, res) => {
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
            }
            else {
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
                technicianId: req.user.id,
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
    }
    catch (error) {
        console.error('Create previous reading error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createPreviousReading = createPreviousReading;
const getReading = async (req, res) => {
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
    }
    catch (error) {
        console.error('Get reading error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getReading = getReading;
//# sourceMappingURL=readings.js.map