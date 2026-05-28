import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, serverError } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const service = await db.service.findUnique({ where: { id } })
    if (!service) return notFound('Service not found')

    return NextResponse.json({ service })
  } catch (error) {
    console.error('Service get error:', error)
    return serverError('Failed to fetch service')
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.service.findUnique({ where: { id } })
    if (!existing) return notFound('Service not found')

    const body = await request.json()
    const { name, slug, description, shortDescription, price, icon, features, category, beforeImage, afterImage, isActive, order } = body

    const service = await db.service.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(slug !== undefined && { slug }),
        ...(description !== undefined && { description }),
        ...(shortDescription !== undefined && { shortDescription }),
        ...(price !== undefined && { price }),
        ...(icon !== undefined && { icon }),
        ...(features !== undefined && { features }),
        ...(category !== undefined && { category }),
        ...(beforeImage !== undefined && { beforeImage }),
        ...(afterImage !== undefined && { afterImage }),
        ...(isActive !== undefined && { isActive }),
        ...(order !== undefined && { order }),
      },
    })

    return NextResponse.json({ service })
  } catch (error) {
    console.error('Service update error:', error)
    return serverError('Failed to update service')
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.service.findUnique({ where: { id } })
    if (!existing) return notFound('Service not found')

    await db.service.delete({ where: { id } })

    return NextResponse.json({ message: 'Service deleted successfully' })
  } catch (error) {
    console.error('Service delete error:', error)
    return serverError('Failed to delete service')
  }
}
