import bcryptjs from 'bcryptjs';
import { NextRequest } from 'next/server';
import { db } from '@/lib/db';

const TOKEN_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Hash a password using bcryptjs with 10 salt rounds
 */
export async function hashPassword(password: string): Promise<string> {
  return bcryptjs.hash(password, 10);
}

/**
 * Verify a password against a bcryptjs hash
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcryptjs.compare(password, hash);
}

/**
 * Create a base64-encoded token with 24h expiry
 */
export function createToken(payload: object): string {
  const data = {
    ...payload,
    exp: Date.now() + TOKEN_EXPIRY_MS,
  };
  return Buffer.from(JSON.stringify(data)).toString('base64');
}

/**
 * Verify and decode a token. Returns payload or null if invalid/expired.
 */
export function verifyToken(token: string): Record<string, unknown> | null {
  try {
    const decoded = JSON.parse(
      Buffer.from(token, 'base64').toString('utf-8')
    );
    if (!decoded.exp || typeof decoded.exp !== 'number') {
      return null;
    }
    if (Date.now() > decoded.exp) {
      return null;
    }
    return decoded as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Read admin_token from cookies, verify it, and return the user from DB.
 * Returns the user object (without password) or null.
 */
export async function getAdminFromRequest(
  request: NextRequest
): Promise<Omit<import('@prisma/client').AdminUser, 'password'> | null> {
  const token = request.cookies.get('admin_token')?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const userId = payload.userId as string | undefined;
  if (!userId) return null;

  const user = await db.adminUser.findUnique({
    where: { id: userId },
  });

  if (!user || !user.isActive) return null;

  const { password: _, ...userWithoutPassword } = user;
  return userWithoutPassword;
}
