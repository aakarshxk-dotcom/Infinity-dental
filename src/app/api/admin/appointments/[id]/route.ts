import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, badRequest, serverError } from '@/lib/auth'
import { v4 as uuidv4 } from 'uuid'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const appointment = await db.appointment.findUnique({
      where: { id },
      include: { patient: true },
    })
    if (!appointment) return notFound('Appointment not found')

    return NextResponse.json({ appointment })
  } catch (error) {
    console.error('Appointment get error:', error)
    return serverError('Failed to fetch appointment')
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.appointment.findUnique({ where: { id } })
    if (!existing) return notFound('Appointment not found')

    const body = await request.json()
    const { patientId, patientName, patientEmail, patientPhone, service, date, timeSlot, status, type, notes, isEmergency } = body

    const updateData: any = {
      ...(patientId !== undefined && { patientId }),
      ...(patientName !== undefined && { patientName }),
      ...(patientEmail !== undefined && { patientEmail }),
      ...(patientPhone !== undefined && { patientPhone }),
      ...(service !== undefined && { service }),
      ...(date !== undefined && { date }),
      ...(timeSlot !== undefined && { timeSlot }),
      ...(type !== undefined && { type }),
      ...(notes !== undefined && { notes }),
      ...(isEmergency !== undefined && { isEmergency }),
    }

    if (status !== undefined) {
      updateData.status = status
      if (status === 'CONFIRMED' && existing.status !== 'CONFIRMED') {
        updateData.roomId = uuidv4()
      }
    }

    const appointment = await db.appointment.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json({ appointment })
  } catch (error) {
    console.error('Appointment update error:', error)
    return serverError('Failed to update appointment')
  }
}
