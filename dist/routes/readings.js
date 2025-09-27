"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const auth_1 = require("../middlewares/auth");
const readings_1 = require("../controllers/readings");
const router = (0, express_1.Router)();
// Multer config
const uploadsDir = path_1.default.join(__dirname, '..', '..', 'uploads');
if (!fs_1.default.existsSync(uploadsDir)) {
    fs_1.default.mkdirSync(uploadsDir, { recursive: true });
}
// Use memory storage; we'll process and write optimized images in controller
const storage = multer_1.default.memoryStorage();
const fileFilter = (req, file, cb) => {
    if (/^image\/(jpeg|png|jpg|webp|heic|heif)$/.test(file.mimetype))
        cb(null, true);
    else
        cb(new Error('Only JPEG, PNG, WEBP, or HEIC images are allowed'));
};
const upload = (0, multer_1.default)({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
// All routes require authentication
router.use(auth_1.authenticate);
// Routes accessible by all authenticated users
router.get('/', readings_1.getReadings);
router.get('/:id', readings_1.getReading);
// Technician and Admin routes
router.post('/', auth_1.technicianOrAdmin, (req, res, next) => {
    upload.single('photo')(req, res, (err) => {
        if (err) {
            return res.status(400).json({ error: err.message || 'Invalid file upload' });
        }
        next();
    });
}, readings_1.createReadingValidation, readings_1.createReading);
// Endpoint for adding previous/historical readings
router.post('/previous', auth_1.technicianOrAdmin, readings_1.createPreviousReadingValidation, readings_1.createPreviousReading);
exports.default = router;
//# sourceMappingURL=readings.js.map