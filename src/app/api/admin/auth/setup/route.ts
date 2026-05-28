import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { badRequest, serverError } from '@/lib/auth'
import { hashPassword } from '../../../../../../admin-auth'

export async function POST() {
  try {
    const adminEmail = process.env.ADMIN_EMAIL
    const adminPassword = process.env.ADMIN_PASSWORD
    const adminName = process.env.ADMIN_NAME

    if (!adminEmail || !adminPassword || !adminName) {
      return badRequest('Admin environment variables not set')
    }

    const existing = await db.adminUser.findUnique({ where: { email: adminEmail } })
    if (existing) {
      return NextResponse.json({ message: 'Admin already exists' })
    }

    const hashed = await hashPassword(adminPassword)
    await db.adminUser.create({
      data: {
        name: adminName,
        email: adminEmail,
        password: hashed,
      },
    })

    return NextResponse.json({ message: 'Admin created successfully' })
  } catch (error) {
    console.error('Admin setup error:', error)
    return serverError('Failed to setup admin')
  }
}
