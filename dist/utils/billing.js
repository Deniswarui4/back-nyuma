"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatKenyanShillings = exports.generateBillNumber = exports.calculateBill = void 0;
const calculateBill = (currentReading, previousReading, ratePerUnit) => {
    const unitsConsumed = Math.max(0, currentReading - previousReading);
    const totalAmount = unitsConsumed * ratePerUnit;
    return {
        unitsConsumed,
        ratePerUnit,
        totalAmount: Math.round(totalAmount * 100) / 100, // Round to 2 decimal places
    };
};
exports.calculateBill = calculateBill;
const generateBillNumber = () => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `BILL-${timestamp}-${random}`;
};
exports.generateBillNumber = generateBillNumber;
const formatKenyanShillings = (amount) => {
    return `KES ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
exports.formatKenyanShillings = formatKenyanShillings;
//# sourceMappingURL=billing.js.map