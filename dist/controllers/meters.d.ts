import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
export declare const createMeterValidation: import("express-validator").ValidationChain[];
export declare const createMeter: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getAllMeters: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getMeter: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const updateMeter: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=meters.d.ts.map