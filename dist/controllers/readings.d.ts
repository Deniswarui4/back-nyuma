import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
export declare const createReadingValidation: import("express-validator").ValidationChain[];
export declare const createPreviousReadingValidation: import("express-validator").ValidationChain[];
export declare const createReading: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getReadings: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const createPreviousReading: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getReading: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=readings.d.ts.map