import { Response } from 'express';
import { AuthRequest } from '../types';
export declare const getAllBills: (req: AuthRequest, res: Response) => Promise<void>;
export declare const getBill: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const markBillAsPaid: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getBillingSummary: (req: AuthRequest, res: Response) => Promise<void>;
export declare const updateOverdueBills: (req: AuthRequest, res: Response) => Promise<void>;
//# sourceMappingURL=bills.d.ts.map