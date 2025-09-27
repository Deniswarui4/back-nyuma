import jwt, { SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { AuthenticatedUser } from '../types';

export const generateToken = (user: AuthenticatedUser): string => {
  const payload = { ...user };
  const secret = process.env.JWT_SECRET!;
  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  } as any);
};

export const verifyToken = (token: string): AuthenticatedUser => {
  return jwt.verify(token, process.env.JWT_SECRET!) as AuthenticatedUser;
};

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, 12);
};

export const comparePassword = async (password: string, hashedPassword: string): Promise<boolean> => {
  return bcrypt.compare(password, hashedPassword);
};

export const generateNumericPassword = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};