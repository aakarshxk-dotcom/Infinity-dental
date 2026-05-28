import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, serverError } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const bill = await db.bill.findUnique({ where: { id }, include: { patient: true } })
    if (!bill) return notFound('Bill not found')

    return NextResponse.json({ bill })
  } catch (error) {
    console.error('Bill get error:', error)
    return serverError('Failed to fetch bill')
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.bill.findUnique({ where: { id } })
    if (!existing) return notFound('Bill not found')

    const body = await request.json()
    const { patientId, appointmentId, patientName, items, subtotal, tax, discount, total, status, paymentMethod, paidAmount, dueDate, notes } = body

    const bill = await db.bill.update({
      where: { id },
      data: {
        ...(patientId !== undefined && { patientId }),
        ...(appointmentId !== undefined && { appointmentId }),
        ...(patientName !== undefined && { patientName }),
        ...(items !== undefined && { items: typeof items === 'string' ? items : JSON.stringify(items) }),
        ...(subtotal !== undefined && { subtotal }),
        ...(tax !== undefined && { tax }),
        ...(discount !== undefined && { discount }),
        ...(total !== undefined && { total }),
        ...(status !== undefined && { status }),
        ...(paymentMethod !== undefined && { paymentMethod }),
        ...(paidAmount !== undefined && { paidAmount }),
        ...(dueDate !== undefined && { dueDate }),
        ...(notes !== undefined && { notes }),
      },
    })

    return NextResponse.json({ bill })
  } catch (error) {
    console.error('Bill update error:', error)
    return serverError('Failed to update bill')
  }
}
