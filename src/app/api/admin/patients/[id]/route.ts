import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, badRequest, serverError } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const patient = await db.patient.findUnique({
      where: { id },
      include: { appointments: { orderBy: { createdAt: 'desc' } }, bills: { orderBy: { createdAt: 'desc' } } },
    })
    if (!patient) return notFound('Patient not found')

    return NextResponse.json({ patient })
  } catch (error) {
    console.error('Patient get error:', error)
    return serverError('Failed to fetch patient')
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.patient.findUnique({ where: { id } })
    if (!existing) return notFound('Patient not found')

    const body = await request.json()
    const { name, email, phone, age, gender, address, bloodGroup, medicalHistory, allergies, emergencyContact, notes, status } = body

    const patient = await db.patient.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(age !== undefined && { age: parseInt(age) }),
        ...(gender !== undefined && { gender }),
        ...(address !== undefined && { address }),
        ...(bloodGroup !== undefined && { bloodGroup }),
        ...(medicalHistory !== undefined && { medicalHistory }),
        ...(allergies !== undefined && { allergies }),
        ...(emergencyContact !== undefined && { emergencyContact }),
        ...(notes !== undefined && { notes }),
        ...(status !== undefined && { status }),
      },
    })

    return NextResponse.json({ patient })
  } catch (error) {
    console.error('Patient update error:', error)
    return serverError('Failed to update patient')
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const existing = await db.patient.findUnique({ where: { id } })
    if (!existing) return notFound('Patient not found')

    await db.patient.delete({ where: { id } })

    return NextResponse.json({ message: 'Patient deleted successfully' })
  } catch (error) {
    console.error('Patient delete error:', error)
    return serverError('Failed to delete patient')
  }
}
