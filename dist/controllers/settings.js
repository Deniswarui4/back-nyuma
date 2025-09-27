"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateKwhRate = exports.updateKwhRateValidation = exports.getKwhRate = void 0;
const client_1 = require("@prisma/client");
const auth_1 = require("../utils/auth");
const express_validator_1 = require("express-validator");
const prisma = new client_1.PrismaClient();
const getKwhRate = async (req, res) => {
    try {
        const setting = await prisma.systemSettings.findUnique({ where: { key: 'kwh_rate' } });
        const value = setting?.value ?? '25.0';
        res.json({ key: 'kwh_rate', value });
    }
    catch (err) {
        console.error('Get KWh rate error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getKwhRate = getKwhRate;
exports.updateKwhRateValidation = [
    (0, express_validator_1.body)('value').toFloat().isFloat({ min: 0 }).withMessage('Rate must be a positive number'),
    (0, express_validator_1.body)('password').isString().notEmpty().withMessage('Password is required'),
];
const updateKwhRate = async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const valueNumber = typeof req.body.value === 'number' ? req.body.value : parseFloat(String(req.body.value));
        if (Number.isNaN(valueNumber)) {
            return res.status(400).json({ error: 'Rate must be a number' });
        }
        // Verify admin password
        const currentUser = await prisma.user.findUnique({ where: { id: req.user.id } });
        if (!currentUser) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const isValid = await (0, auth_1.comparePassword)(String(req.body.password), currentUser.password);
        if (!isValid) {
            return res.status(401).json({ error: 'Invalid password' });
        }
        const setting = await prisma.systemSettings.upsert({
            where: { key: 'kwh_rate' },
            update: { value: valueNumber.toString() },
            create: { key: 'kwh_rate', value: valueNumber.toString(), description: 'Default rate per KWh in Kenyan Shillings' },
        });
        res.json({ message: 'KWh rate updated', key: setting.key, value: setting.value });
    }
    catch (err) {
        console.error('Update KWh rate error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.updateKwhRate = updateKwhRate;
//# sourceMappingURL=settings.js.map