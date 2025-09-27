import { Request } from 'express';
import { UserRole } from '@prisma/client';
export interface AuthenticatedUser {
    id: string;
    phoneNumber: string;
    role: UserRole;
    name?: string;
}
export interface AuthRequest extends Request {
    user?: AuthenticatedUser;
}
export interface LoginRequest {
    phoneNumber: string;
    password: string;
}
export interface CreateUserRequest {
    phoneNumber: string;
    password?: string;
    role: UserRole;
    name?: string;
}
export interface MeterData {
    meterNumber: string;
    plotNumber: string;
    coordinates?: string;
    location?: string;
    landlordId: string;
}
export interface MeterReadingData {
    meterId: string;
    reading: number;
}
export interface BillCalculation {
    unitsConsumed: number;
    ratePerUnit: number;
    totalAmount: number;
}
//# sourceMappingURL=index.d.ts.map