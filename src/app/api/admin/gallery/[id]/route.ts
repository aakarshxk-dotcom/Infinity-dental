import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, serverError } from '@/lib/auth'

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.galleryImage.findUnique({ where: { id } })
    if (!existing) return notFound('Gallery image not found')

    await db.galleryImage.delete({ where: { id } })

    return NextResponse.json({ message: 'Gallery image deleted successfully' })
  } catch (error) {
    console.error('Gallery delete error:', error)
    return serverError('Failed to delete gallery image')
  }
}
