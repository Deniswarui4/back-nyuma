"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const bills_1 = require("../controllers/bills");
const router = (0, express_1.Router)();
// All routes require authentication
router.use(auth_1.authenticate);
// Routes accessible by all authenticated users
router.get('/', bills_1.getAllBills);
router.get('/summary', bills_1.getBillingSummary);
router.get('/:id', bills_1.getBill);
// Admin only routes
router.patch('/:id/pay', auth_1.adminOnly, bills_1.markBillAsPaid);
router.post('/update-overdue', auth_1.adminOnly, bills_1.updateOverdueBills);
exports.default = router;
//# sourceMappingURL=bills.js.map