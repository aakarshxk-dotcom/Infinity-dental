import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, badRequest, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const services = await db.service.findMany({ orderBy: { order: 'asc' } })

    return NextResponse.json({ services })
  } catch (error) {
    console.error('Services list error:', error)
    return serverError('Failed to fetch services')
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const body = await request.json()
    const { name, slug, description, shortDescription, price, icon, features, category, beforeImage, afterImage, isActive, order } = body

    if (!name || !slug || !description) {
      return badRequest('Name, slug, and description are required')
    }

    const existing = await db.service.findUnique({ where: { slug } })
    if (existing) {
      return badRequest('A service with this slug already exists')
    }

    const service = await db.service.create({
      data: {
        name,
        slug,
        description,
        shortDescription: shortDescription || '',
        price: price || null,
        icon: icon || null,
        features: features || null,
        category: category || 'general',
        beforeImage: beforeImage || null,
        afterImage: afterImage || null,
        isActive: isActive !== undefined ? isActive : true,
        order: order || 0,
      },
    })

    return NextResponse.json({ service }, { status: 201 })
  } catch (error) {
    console.error('Service create error:', error)
    return serverError('Failed to create service')
  }
}
