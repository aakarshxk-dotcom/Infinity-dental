import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const skip = (page - 1) * limit
    const unread = searchParams.get('unread')

    const where: any = {}
    if (unread === 'true') where.isRead = false

    const [notifications, total, unreadCount] = await Promise.all([
      db.notification.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      db.notification.count({ where }),
      db.notification.count({ where: { isRead: false } }),
    ])

    return NextResponse.json({ notifications, total, unreadCount, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error('Notifications list error:', error)
    return serverError('Failed to fetch notifications')
  }
}
