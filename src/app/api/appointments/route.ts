import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const session = await getServerSession()
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const appointments = await db.appointment.findMany({
      where: { patientEmail: session.user.email },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })
    return NextResponse.json(appointments)
  } catch (error) {
    console.error('Appointments fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession()
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const body = await request.json()
    const { service, date, timeSlot, notes } = body
    if (!service || !date || !timeSlot) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const appointment = await db.appointment.create({
      data: {
        patientName: session.user.name || 'Patient',
        patientEmail: session.user.email,
        patientPhone: '',
        service,
        date,
        timeSlot,
        notes: notes || null,
        status: 'PENDING',
        type: 'in-person',
      },
    })
    return NextResponse.json(appointment, { status: 201 })
  } catch (error) {
    console.error('Appointment creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
