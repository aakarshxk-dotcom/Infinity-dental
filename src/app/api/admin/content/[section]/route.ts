import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, serverError } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ section: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { section } = await params
    const content = await db.websiteContent.findUnique({ where: { section } })
    if (!content) return notFound('Content section not found')

    return NextResponse.json({ content })
  } catch (error) {
    console.error('Content get error:', error)
    return serverError('Failed to fetch content')
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ section: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { section } = await params
    const body = await request.json()
    const { title, subtitle, content, images, isActive } = body

    const updated = await db.websiteContent.upsert({
      where: { section },
      update: {
        ...(title !== undefined && { title }),
        ...(subtitle !== undefined && { subtitle }),
        ...(content !== undefined && { content }),
        ...(images !== undefined && { images }),
        ...(isActive !== undefined && { isActive }),
      },
      create: {
        section,
        title: title || null,
        subtitle: subtitle || null,
        content: content || null,
        images: images || null,
        isActive: isActive !== undefined ? isActive : true,
      },
    })

    return NextResponse.json({ content: updated })
  } catch (error) {
    console.error('Content update error:', error)
    return serverError('Failed to update content')
  }
}
