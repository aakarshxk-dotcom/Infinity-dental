import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, badRequest, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')

    const where: any = {}
    if (category) where.category = category

    const images = await db.galleryImage.findMany({ where, orderBy: { order: 'asc' } })

    return NextResponse.json({ images })
  } catch (error) {
    console.error('Gallery list error:', error)
    return serverError('Failed to fetch gallery')
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const body = await request.json()
    const { title, category, imageUrl, description, isFeatured, order } = body

    if (!title || !imageUrl) {
      return badRequest('Title and imageUrl are required')
    }

    const image = await db.galleryImage.create({
      data: {
        title,
        category: category || 'clinic',
        imageUrl,
        description: description || null,
        isFeatured: isFeatured || false,
        order: order || 0,
      },
    })

    return NextResponse.json({ image }, { status: 201 })
  } catch (error) {
    console.error('Gallery create error:', error)
    return serverError('Failed to create gallery image')
  }
}
