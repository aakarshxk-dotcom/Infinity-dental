import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, badRequest, serverError } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const course = await db.course.findUnique({
      where: { id },
      include: {
        enrollments: { include: { user: { select: { id: true, name: true, email: true } } } },
        _count: { select: { enrollments: true, paymentProofs: true } },
      },
    })
    if (!course) return notFound('Course not found')

    return NextResponse.json({ course })
  } catch (error) {
    console.error('Course get error:', error)
    return serverError('Failed to fetch course')
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.course.findUnique({ where: { id } })
    if (!existing) return notFound('Course not found')

    const body = await request.json()
    const { title, slug, description, price, thumbnailUrl, videoUrl, fileUrl, isPublished } = body

    const course = await db.course.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(slug !== undefined && { slug }),
        ...(description !== undefined && { description }),
        ...(price !== undefined && { price: parseFloat(price) }),
        ...(thumbnailUrl !== undefined && { thumbnailUrl }),
        ...(videoUrl !== undefined && { videoUrl }),
        ...(fileUrl !== undefined && { fileUrl }),
        ...(isPublished !== undefined && { isPublished }),
      },
    })

    return NextResponse.json({ course })
  } catch (error) {
    console.error('Course update error:', error)
    return serverError('Failed to update course')
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.course.findUnique({ where: { id } })
    if (!existing) return notFound('Course not found')

    await db.course.delete({ where: { id } })

    return NextResponse.json({ message: 'Course deleted successfully' })
  } catch (error) {
    console.error('Course delete error:', error)
    return serverError('Failed to delete course')
  }
}
