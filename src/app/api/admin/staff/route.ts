import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, badRequest, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const staff = await db.staff.findMany({ orderBy: { name: 'asc' } })

    return NextResponse.json({ staff })
  } catch (error) {
    console.error('Staff list error:', error)
    return serverError('Failed to fetch staff')
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const body = await request.json()
    const { name, email, phone, role, department, specialization, joinDate, salary, avatar, isActive } = body

    if (!name || !email || !phone || !role) {
      return badRequest('Name, email, phone, and role are required')
    }

    const existing = await db.staff.findUnique({ where: { email } })
    if (existing) {
      return badRequest('A staff member with this email already exists')
    }

    const staff = await db.staff.create({
      data: {
        name,
        email,
        phone,
        role,
        department: department || null,
        specialization: specialization || null,
        joinDate: joinDate || null,
        salary: salary || null,
        avatar: avatar || null,
        isActive: isActive !== undefined ? isActive : true,
      },
    })

    return NextResponse.json({ staff }, { status: 201 })
  } catch (error) {
    console.error('Staff create error:', error)
    return serverError('Failed to create staff')
  }
}
