import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, badRequest, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit
    const published = searchParams.get('published')

    const where: any = {}
    if (published !== null) where.isPublished = published === 'true'

    const [courses, total] = await Promise.all([
      db.course.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' }, include: { _count: { select: { enrollments: true } } } }),
      db.course.count({ where }),
    ])

    return NextResponse.json({ courses, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error('Courses list error:', error)
    return serverError('Failed to fetch courses')
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const body = await request.json()
    const { title, slug, description, price, thumbnailUrl, videoUrl, fileUrl, isPublished } = body

    if (!title || !slug || !description || price === undefined) {
      return badRequest('Title, slug, description, and price are required')
    }

    const existing = await db.course.findUnique({ where: { slug } })
    if (existing) {
      return badRequest('A course with this slug already exists')
    }

    const course = await db.course.create({
      data: {
        title,
        slug,
        description,
        price: parseFloat(price),
        thumbnailUrl: thumbnailUrl || null,
        videoUrl: videoUrl || null,
        fileUrl: fileUrl || null,
        isPublished: isPublished || false,
      },
    })

    return NextResponse.json({ course }, { status: 201 })
  } catch (error) {
    console.error('Course create error:', error)
    return serverError('Failed to create course')
  }
}
