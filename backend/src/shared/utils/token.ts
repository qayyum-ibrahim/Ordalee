import crypto from 'crypto';
import jwt from 'jsonwebtoken';

export const REFRESH_TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export interface AccessTokenPayload {
  userId: string;
}

export interface RefreshTokenPayload extends AccessTokenPayload {
  sessionId?: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET!, { expiresIn: '15m' });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!) as AccessTokenPayload;
}

export function signRefreshToken(payload: Required<RefreshTokenPayload>): string {
  // The random id keeps two tokens made in the same second different.
  return jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET!, {
    expiresIn: REFRESH_TOKEN_LIFETIME_MS / 1000,
    jwtid: crypto.randomUUID(),
  });
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET!) as RefreshTokenPayload;
}