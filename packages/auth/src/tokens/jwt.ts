import { SignJWT, jwtVerify, JWTPayload } from 'jose';
import { UserRole } from '@prisma/client';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'metalhub-dev-secret-change-in-production-min-32-chars'
);

const ACCESS_TOKEN_EXPIRY = process.env.ACCESS_TOKEN_EXPIRY || '15m';
const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || '7d';
const MAGIC_LINK_EXPIRY = process.env.MAGIC_LINK_EXPIRY || '15m';
const RESET_TOKEN_EXPIRY = process.env.RESET_TOKEN_EXPIRY || '1h';

export interface TokenPayload extends JWTPayload {
  sub: string;           // userId
  email: string;
  phone: string;
  role: UserRole;
  type: 'access' | 'refresh' | 'magic-link' | 'reset';
  sessionId?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // seconds
}

export async function createAccessToken(
  userId: string,
  email: string,
  phone: string,
  role: UserRole,
  sessionId?: string
): Promise<string> {
  return new SignJWT({
    sub: userId,
    email,
    phone,
    role,
    type: 'access',
    sessionId,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRY)
    .sign(JWT_SECRET);
}

export async function createRefreshToken(
  userId: string,
  email: string,
  phone: string,
  role: UserRole,
  sessionId?: string
): Promise<string> {
  return new SignJWT({
    sub: userId,
    email,
    phone,
    role,
    type: 'refresh',
    sessionId,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(REFRESH_TOKEN_EXPIRY)
    .sign(JWT_SECRET);
}

export async function createTokenPair(
  userId: string,
  email: string,
  phone: string,
  role: UserRole,
  sessionId?: string
): Promise<TokenPair> {
  const [accessToken, refreshToken] = await Promise.all([
    createAccessToken(userId, email, phone, role, sessionId),
    createRefreshToken(userId, email, phone, role, sessionId),
  ]);

  // Extract expiry from access token (15m = 900s)
  const expiresIn = 900;

  return { accessToken, refreshToken, expiresIn };
}

export async function createMagicLinkToken(
  userId: string,
  email: string,
  redirectTo?: string
): Promise<string> {
  return new SignJWT({
    sub: userId,
    email,
    type: 'magic-link',
    redirectTo,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(MAGIC_LINK_EXPIRY)
    .sign(JWT_SECRET);
}

export async function createResetPasswordToken(userId: string, email: string): Promise<string> {
  return new SignJWT({
    sub: userId,
    email,
    type: 'reset',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(RESET_TOKEN_EXPIRY)
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as TokenPayload;
  } catch {
    return null;
  }
}

export async function verifyAccessToken(token: string): Promise<TokenPayload | null> {
  const payload = await verifyToken(token);
  if (!payload || payload.type !== 'access') return null;
  return payload;
}

export async function verifyRefreshToken(token: string): Promise<TokenPayload | null> {
  const payload = await verifyToken(token);
  if (!payload || payload.type !== 'refresh') return null;
  return payload;
}

export async function verifyMagicLinkToken(token: string): Promise<TokenPayload | null> {
  const payload = await verifyToken(token);
  if (!payload || payload.type !== 'magic-link') return null;
  return payload;
}

export async function verifyResetToken(token: string): Promise<TokenPayload | null> {
  const payload = await verifyToken(token);
  if (!payload || payload.type !== 'reset') return null;
  return payload;
}

export function extractTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null;
  return parts[1];
}

export function getTokenExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    if (!payload.exp) return null;
    return payload.exp * 1000 - Date.now(); // milliseconds until expiry
  } catch {
    return null;
  }
}