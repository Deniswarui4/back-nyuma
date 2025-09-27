"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const auth_2 = require("../controllers/auth");
const router = (0, express_1.Router)();
// Public routes
router.post('/login', auth_2.loginValidation, auth_2.login);
// Protected routes (require authentication)
router.get('/profile', auth_1.authenticate, auth_2.getProfile);
// Admin only routes
router.post('/users', auth_1.authenticate, auth_1.adminOnly, auth_2.createUserValidation, auth_2.createUser);
router.get('/users', auth_1.authenticate, auth_1.adminOnly, auth_2.getAllUsers);
router.post('/users/:userId/reset-password', auth_1.authenticate, auth_1.adminOnly, auth_2.resetUserPassword);
router.put('/users/:userId', auth_1.authenticate, auth_1.adminOnly, auth_2.updateUser);
router.delete('/users/:userId', auth_1.authenticate, auth_1.adminOnly, auth_2.deleteUser);
exports.default = router;
//# sourceMappingURL=auth.js.map