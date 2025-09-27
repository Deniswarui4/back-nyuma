"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const settings_1 = require("../controllers/settings");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/kwh-rate', auth_1.adminOnly, settings_1.getKwhRate);
router.put('/kwh-rate', auth_1.adminOnly, settings_1.updateKwhRateValidation, settings_1.updateKwhRate);
exports.default = router;
//# sourceMappingURL=settings.js.map