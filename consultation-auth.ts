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
 * Create a base64-encoded token with 24h expiry for consultation users
 */
export function createConsultationToken(payload: object): string {
  const data = {
    ...payload,
    type: 'consultation',
    exp: Date.now() + TOKEN_EXPIRY_MS,
  };
  return Buffer.from(JSON.stringify(data)).toString('base64');
}

/**
 * Verify and decode a consultation token. Returns payload or null if invalid/expired.
 */
export function verifyConsultationToken(
  token: string
): Record<string, unknown> | null {
  try {
    const decoded = JSON.parse(
      Buffer.from(token, 'base64').toString('utf-8')
    );
    if (!decoded.exp || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.type !== 'consultation') {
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
 * Read consultation_token from cookies or Authorization header,
 * verify it, and return the user from DB.
 * Returns the user object (without password) or null.
 */
export async function getConsultationUserFromRequest(
  request: NextRequest
): Promise<Omit<import('@prisma/client').ConsultationUser, 'password'> | null> {
  // Try cookie first, then Authorization header
  let token = request.cookies.get('consultation_token')?.value;

  if (!token) {
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }
  }

  if (!token) return null;

  const payload = verifyConsultationToken(token);
  if (!payload) return null;

  const userId = payload.userId as string | undefined;
  if (!userId) return null;

  const user = await db.consultationUser.findUnique({
    where: { id: userId },
  });

  if (!user || !user.isActive) return null;

  const { password: _, ...userWithoutPassword } = user;
  return userWithoutPassword;
}
