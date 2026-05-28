import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { notFound, serverError } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    const course = await db.course.findFirst({
      where: { OR: [{ id }, { slug: id }], isPublished: true },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        price: true,
        thumbnailUrl: true,
        videoUrl: true,
        fileUrl: true,
        createdAt: true,
      },
    })

    if (!course) return notFound('Course not found')

    return NextResponse.json({ course })
  } catch (error) {
    console.error('Public course get error:', error)
    return serverError('Failed to fetch course')
  }
}
