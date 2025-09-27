"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const meters_1 = require("../controllers/meters");
const router = (0, express_1.Router)();
// All routes require authentication
router.use(auth_1.authenticate);
// Routes accessible by all authenticated users
router.get('/', meters_1.getAllMeters);
router.get('/:id', meters_1.getMeter);
// Admin only routes
router.post('/', auth_1.adminOnly, meters_1.createMeterValidation, meters_1.createMeter);
router.put('/:id', auth_1.adminOnly, meters_1.updateMeter);
exports.default = router;
//# sourceMappingURL=meters.js.map