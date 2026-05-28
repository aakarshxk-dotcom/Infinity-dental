import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, serverError } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const post = await db.blogPost.findUnique({ where: { id } })
    if (!post) return notFound('Blog post not found')

    return NextResponse.json({ post })
  } catch (error) {
    console.error('Blog get error:', error)
    return serverError('Failed to fetch blog post')
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.blogPost.findUnique({ where: { id } })
    if (!existing) return notFound('Blog post not found')

    const body = await request.json()
    const { title, slug, excerpt, content, coverImage, author, category, tags, isPublished } = body

    const post = await db.blogPost.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(slug !== undefined && { slug }),
        ...(excerpt !== undefined && { excerpt }),
        ...(content !== undefined && { content }),
        ...(coverImage !== undefined && { coverImage }),
        ...(author !== undefined && { author }),
        ...(category !== undefined && { category }),
        ...(tags !== undefined && { tags: typeof tags === 'string' ? tags : JSON.stringify(tags) }),
        ...(isPublished !== undefined && { isPublished, publishedAt: isPublished ? new Date() : null }),
      },
    })

    return NextResponse.json({ post })
  } catch (error) {
    console.error('Blog update error:', error)
    return serverError('Failed to update blog post')
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.blogPost.findUnique({ where: { id } })
    if (!existing) return notFound('Blog post not found')

    await db.blogPost.delete({ where: { id } })

    return NextResponse.json({ message: 'Blog post deleted successfully' })
  } catch (error) {
    console.error('Blog delete error:', error)
    return serverError('Failed to delete blog post')
  }
}
