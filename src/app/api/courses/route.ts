import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { badRequest, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    const [courses, total] = await Promise.all([
      db.course.findMany({
        where: { isPublished: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          price: true,
          thumbnailUrl: true,
          isPublished: true,
          createdAt: true,
        },
      }),
      db.course.count({ where: { isPublished: true } }),
    ])

    return NextResponse.json({ courses, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error('Public courses list error:', error)
    return serverError('Failed to fetch courses')
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { userId, courseId, screenshotUrl } = body

    if (!userId || !courseId || !screenshotUrl) {
      return badRequest('userId, courseId, and screenshotUrl are required')
    }

    const user = await db.user.findUnique({ where: { id: userId } })
    if (!user) {
      return badRequest('User not found')
    }

    const course = await db.course.findUnique({ where: { id: courseId } })
    if (!course || !course.isPublished) {
      return badRequest('Course not found or not available')
    }

    const existing = await db.paymentProof.findFirst({
      where: { userId, courseId, status: 'PENDING' },
    })
    if (existing) {
      return badRequest('You already have a pending payment proof for this course')
    }

    const paymentProof = await db.paymentProof.create({
      data: {
        userId,
        courseId,
        screenshotUrl,
      },
    })

    return NextResponse.json({ paymentProof }, { status: 201 })
  } catch (error) {
    console.error('Purchase intent error:', error)
    return serverError('Failed to create purchase intent')
  }
}
