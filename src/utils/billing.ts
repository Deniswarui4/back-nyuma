import { BillCalculation } from '../types';

export const calculateBill = (
  currentReading: number,
  previousReading: number,
  ratePerUnit: number
): BillCalculation => {
  const unitsConsumed = Math.max(0, currentReading - previousReading);
  const totalAmount = unitsConsumed * ratePerUnit;

  return {
    unitsConsumed,
    ratePerUnit,
    totalAmount: Math.round(totalAmount * 100) / 100, // Round to 2 decimal places
  };
};

export const generateBillNumber = (): string => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `BILL-${timestamp}-${random}`;
};

export const formatKenyanShillings = (amount: number): string => {
  return `KES ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};