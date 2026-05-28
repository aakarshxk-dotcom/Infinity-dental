import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, serverError } from '@/lib/auth'
import { v4 as uuidv4 } from 'uuid'

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { appointmentId } = await request.json()
    if (!appointmentId) {
      return NextResponse.json({ error: 'appointmentId is required' }, { status: 400 })
    }

    const appointment: any = await db.appointment.findUnique({
      where: { id: appointmentId },
    })

    if (!appointment) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 })
    }

    if (appointment.status !== 'CONFIRMED') {
      return NextResponse.json({ error: 'Appointment must be confirmed first' }, { status: 400 })
    }

    let roomId = appointment.roomId
    if (!roomId) {
      roomId = uuidv4()
      await db.appointment.update({
        where: { id: appointmentId },
        data: { roomId } as any,
      })
    }

    return NextResponse.json({
      roomId,
      appointmentId: appointment.id,
      patientName: appointment.patientName,
      service: appointment.service,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    })
  } catch (error) {
    console.error('Room create error:', error)
    return serverError('Failed to create room')
  }
}
