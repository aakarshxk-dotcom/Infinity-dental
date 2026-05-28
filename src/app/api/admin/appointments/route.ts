import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, badRequest, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const date = searchParams.get('date')
    const search = searchParams.get('search') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    const where: any = {}
    if (status) where.status = status
    if (date) where.date = date
    if (search) {
      where.OR = [
        { patientName: { contains: search } },
        { patientEmail: { contains: search } },
        { patientPhone: { contains: search } },
        { service: { contains: search } },
      ]
    }

    const [appointments, total] = await Promise.all([
      db.appointment.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' }, include: { patient: true } }),
      db.appointment.count({ where }),
    ])

    return NextResponse.json({ appointments, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error('Appointments list error:', error)
    return serverError('Failed to fetch appointments')
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const body = await request.json()
    const { patientId, patientName, patientEmail, patientPhone, service, date, timeSlot, type, notes, isEmergency } = body

    if (!patientName || !patientEmail || !patientPhone || !service || !date || !timeSlot) {
      return badRequest('Missing required fields')
    }

    const appointment = await db.appointment.create({
      data: {
        patientId: patientId || null,
        patientName,
        patientEmail,
        patientPhone,
        service,
        date,
        timeSlot,
        type: type || 'in-person',
        notes,
        isEmergency: isEmergency || false,
      },
    })

    return NextResponse.json({ appointment }, { status: 201 })
  } catch (error) {
    console.error('Appointment create error:', error)
    return serverError('Failed to create appointment')
  }
}
