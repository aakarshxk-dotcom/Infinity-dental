import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const content = await db.websiteContent.findMany({ orderBy: { section: 'asc' } })

    return NextResponse.json({ content })
  } catch (error) {
    console.error('Content list error:', error)
    return serverError('Failed to fetch content')
  }
}
