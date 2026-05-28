import { NextRequest } from 'next/server'
import { db } from '@/lib/db'

export async function getAuthUser(request: NextRequest) {
  const token = request.cookies.get('admin_token')?.value
  if (!token) return null
  try {
    const payload = JSON.parse(Buffer.from(token, 'base64').toString())
    if (payload.exp && payload.exp < Date.now()) return null
    const user = await db.adminUser.findUnique({ where: { id: payload.userId } })
    if (!user || !user.isActive) return null
    return user
  } catch {
    return null
  }
}

export function unauthorized() {
  return Response.json({ error: 'Unauthorized' }, { status: 401 })
}

export function badRequest(message: string) {
  return Response.json({ error: message }, { status: 400 })
}

export function notFound(message: string) {
  return Response.json({ error: message }, { status: 404 })
}

export function serverError(message: string) {
  return Response.json({ error: message }, { status: 500 })
}
