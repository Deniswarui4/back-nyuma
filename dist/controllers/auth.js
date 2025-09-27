"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteUser = exports.updateUser = exports.resetUserPassword = exports.getAllUsers = exports.getProfile = exports.createUser = exports.login = exports.createUserValidation = exports.loginValidation = void 0;
const client_1 = require("@prisma/client");
const express_validator_1 = require("express-validator");
const auth_1 = require("../utils/auth");
const prisma = new client_1.PrismaClient();
exports.loginValidation = [
    (0, express_validator_1.body)('phoneNumber').notEmpty().withMessage('Phone number is required'),
    (0, express_validator_1.body)('password').notEmpty().withMessage('Password is required'),
];
exports.createUserValidation = [
    (0, express_validator_1.body)('phoneNumber').notEmpty().withMessage('Phone number is required'),
    (0, express_validator_1.body)('role').isIn(['ADMIN', 'TECHNICIAN', 'LANDLORD']).withMessage('Valid role is required'),
    (0, express_validator_1.body)('name').optional().isString().withMessage('Name must be a string'),
];
const login = async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { phoneNumber, password } = req.body;
        const user = await prisma.user.findUnique({
            where: { phoneNumber },
        });
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const isPasswordValid = await (0, auth_1.comparePassword)(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const authUser = {
            id: user.id,
            phoneNumber: user.phoneNumber,
            role: user.role,
            name: user.name || undefined,
        };
        const token = (0, auth_1.generateToken)(authUser);
        res.json({
            message: 'Login successful',
            user: authUser,
            token,
        });
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.login = login;
const createUser = async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { phoneNumber, password, role, name } = req.body;
        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { phoneNumber },
        });
        if (existingUser) {
            return res.status(400).json({ error: 'User with this phone number already exists' });
        }
        // Generate password if not provided
        const finalPassword = password || (0, auth_1.generateNumericPassword)();
        const hashedPassword = await (0, auth_1.hashPassword)(finalPassword);
        const user = await prisma.user.create({
            data: {
                phoneNumber,
                password: hashedPassword,
                role,
                name,
                createdBy: req.user?.id,
            },
        });
        res.status(201).json({
            message: 'User created successfully',
            user: {
                id: user.id,
                phoneNumber: user.phoneNumber,
                role: user.role,
                name: user.name,
                createdAt: user.createdAt,
            },
            generatedPassword: password ? undefined : finalPassword,
        });
    }
    catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.createUser = createUser;
const getProfile = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                phoneNumber: true,
                role: true,
                name: true,
                createdAt: true,
            },
        });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ user });
    }
    catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getProfile = getProfile;
const getAllUsers = async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                phoneNumber: true,
                role: true,
                name: true,
                createdAt: true,
                _count: {
                    select: {
                        meters: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
        res.json({ users });
    }
    catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.getAllUsers = getAllUsers;
const resetUserPassword = async (req, res) => {
    try {
        const { userId } = req.params;
        const user = await prisma.user.findUnique({
            where: { id: userId },
        });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        const newPassword = (0, auth_1.generateNumericPassword)();
        const hashedPassword = await (0, auth_1.hashPassword)(newPassword);
        await prisma.user.update({
            where: { id: userId },
            data: { password: hashedPassword },
        });
        res.json({
            message: 'Password reset successfully',
            newPassword,
            user: {
                id: user.id,
                phoneNumber: user.phoneNumber,
                name: user.name,
            },
        });
    }
    catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.resetUserPassword = resetUserPassword;
const updateUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { name, role } = req.body;
        const user = await prisma.user.findUnique({
            where: { id: userId },
        });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: {
                name: name || user.name,
                role: role || user.role,
            },
            select: {
                id: true,
                phoneNumber: true,
                role: true,
                name: true,
                createdAt: true,
            },
        });
        res.json({
            message: 'User updated successfully',
            user: updatedUser,
        });
    }
    catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.updateUser = updateUser;
const deleteUser = async (req, res) => {
    try {
        const { userId } = req.params;
        // Check if user exists
        const user = await prisma.user.findUnique({
            where: { id: userId },
        });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        // Don't allow deleting own account
        if (user.id === req.user?.id) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }
        await prisma.user.delete({
            where: { id: userId },
        });
        res.json({ message: 'User deleted successfully' });
    }
    catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.deleteUser = deleteUser;
//# sourceMappingURL=auth.js.map