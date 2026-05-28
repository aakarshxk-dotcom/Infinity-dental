import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, serverError } from '@/lib/auth'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const course = await db.course.findUnique({ where: { id } })
    if (!course) return notFound('Course not found')

    const updated = await db.course.update({
      where: { id },
      data: { isPublished: !course.isPublished },
    })

    return NextResponse.json({ course: updated })
  } catch (error) {
    console.error('Course publish toggle error:', error)
    return serverError('Failed to toggle course publish status')
  }
}
