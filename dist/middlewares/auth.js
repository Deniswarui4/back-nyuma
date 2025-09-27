"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.landlordOrAdmin = exports.technicianOrAdmin = exports.adminOnly = exports.authorize = exports.authenticate = void 0;
const client_1 = require("@prisma/client");
const auth_1 = require("../utils/auth");
const authenticate = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Access token required' });
        }
        const token = authHeader.split(' ')[1];
        const decoded = (0, auth_1.verifyToken)(token);
        req.user = decoded;
        next();
    }
    catch (error) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
};
exports.authenticate = authenticate;
const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        next();
    };
};
exports.authorize = authorize;
// Specific role middlewares for convenience
exports.adminOnly = (0, exports.authorize)(client_1.UserRole.ADMIN);
exports.technicianOrAdmin = (0, exports.authorize)(client_1.UserRole.TECHNICIAN, client_1.UserRole.ADMIN);
exports.landlordOrAdmin = (0, exports.authorize)(client_1.UserRole.LANDLORD, client_1.UserRole.ADMIN);
//# sourceMappingURL=auth.js.map