import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { notFound, serverError } from '@/lib/auth'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params

    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const appointment: any = await db.appointment.findFirst({
      where: { roomId } as any,
    })

    if (!appointment) {
      return notFound('Room not found')
    }

    const userEmail = session.user.email
    const isAdmin = (session.user as any)?.role === 'ADMIN'
    const isOwner = appointment.patientEmail === userEmail

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json({
      roomId: appointment.roomId,
      appointmentId: appointment.id,
      patientName: appointment.patientName,
      patientEmail: appointment.patientEmail,
      service: appointment.service,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      status: appointment.status,
      isAdmin,
      isOwner,
    })
  } catch (error) {
    console.error('Room get error:', error)
    return serverError('Failed to fetch room')
  }
}
