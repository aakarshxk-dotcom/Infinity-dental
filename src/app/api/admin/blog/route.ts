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
    const category = searchParams.get('category')
    const published = searchParams.get('published')

    const where: any = {}
    if (category) where.category = category
    if (published !== null) where.isPublished = published === 'true'

    const [posts, total] = await Promise.all([
      db.blogPost.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      db.blogPost.count({ where }),
    ])

    return NextResponse.json({ posts, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error('Blog list error:', error)
    return serverError('Failed to fetch blog posts')
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const body = await request.json()
    const { title, slug, excerpt, content, coverImage, author, category, tags, isPublished } = body

    if (!title || !slug || !content) {
      return badRequest('Title, slug, and content are required')
    }

    const existing = await db.blogPost.findUnique({ where: { slug } })
    if (existing) {
      return badRequest('A blog post with this slug already exists')
    }

    const post = await db.blogPost.create({
      data: {
        title,
        slug,
        excerpt: excerpt || null,
        content,
        coverImage: coverImage || null,
        author: author || null,
        category: category || null,
        tags: tags ? (typeof tags === 'string' ? tags : JSON.stringify(tags)) : null,
        isPublished: isPublished || false,
        publishedAt: isPublished ? new Date() : null,
      },
    })

    return NextResponse.json({ post }, { status: 201 })
  } catch (error) {
    console.error('Blog create error:', error)
    return serverError('Failed to create blog post')
  }
}
