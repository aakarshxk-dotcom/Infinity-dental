import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, serverError } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const staff = await db.staff.findUnique({ where: { id } })
    if (!staff) return notFound('Staff member not found')

    return NextResponse.json({ staff })
  } catch (error) {
    console.error('Staff get error:', error)
    return serverError('Failed to fetch staff')
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.staff.findUnique({ where: { id } })
    if (!existing) return notFound('Staff member not found')

    const body = await request.json()
    const { name, email, phone, role, department, specialization, joinDate, salary, avatar, isActive } = body

    const staff = await db.staff.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(role !== undefined && { role }),
        ...(department !== undefined && { department }),
        ...(specialization !== undefined && { specialization }),
        ...(joinDate !== undefined && { joinDate }),
        ...(salary !== undefined && { salary }),
        ...(avatar !== undefined && { avatar }),
        ...(isActive !== undefined && { isActive }),
      },
    })

    return NextResponse.json({ staff })
  } catch (error) {
    console.error('Staff update error:', error)
    return serverError('Failed to update staff')
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.staff.findUnique({ where: { id } })
    if (!existing) return notFound('Staff member not found')

    await db.staff.delete({ where: { id } })

    return NextResponse.json({ message: 'Staff member deleted successfully' })
  } catch (error) {
    console.error('Staff delete error:', error)
    return serverError('Failed to delete staff')
  }
}
