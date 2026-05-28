import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, badRequest, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    const where = search
      ? {
          OR: [
            { name: { contains: search } },
            { email: { contains: search } },
            { phone: { contains: search } },
          ],
        }
      : {}

    const [patients, total] = await Promise.all([
      db.patient.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      db.patient.count({ where }),
    ])

    return NextResponse.json({ patients, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error('Patients list error:', error)
    return serverError('Failed to fetch patients')
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const body = await request.json()
    const { name, email, phone, age, gender, address, bloodGroup, medicalHistory, allergies, emergencyContact, notes } = body

    if (!name || !email || !phone) {
      return badRequest('Name, email, and phone are required')
    }

    const patient = await db.patient.create({
      data: { name, email, phone, age: age ? parseInt(age) : null, gender, address, bloodGroup, medicalHistory, allergies, emergencyContact, notes },
    })

    return NextResponse.json({ patient }, { status: 201 })
  } catch (error) {
    console.error('Patient create error:', error)
    return serverError('Failed to create patient')
  }
}
