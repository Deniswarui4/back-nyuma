import { Request, Response } from 'express';
import { AuthRequest } from '../types';
export declare const getKwhRate: (req: Request, res: Response) => Promise<void>;
export declare const updateKwhRateValidation: import("express-validator").ValidationChain[];
export declare const updateKwhRate: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=settings.d.ts.map