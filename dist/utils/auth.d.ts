import { AuthenticatedUser } from '../types';
export declare const generateToken: (user: AuthenticatedUser) => string;
export declare const verifyToken: (token: string) => AuthenticatedUser;
export declare const hashPassword: (password: string) => Promise<string>;
export declare const comparePassword: (password: string, hashedPassword: string) => Promise<boolean>;
export declare const generateNumericPassword: () => string;
//# sourceMappingURL=auth.d.ts.map