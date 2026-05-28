import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, badRequest, serverError } from '@/lib/auth'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAuthUser(request as any)
    if (!admin) return unauthorized()

    const { id } = await params
    const paymentProof = await db.paymentProof.findUnique({ where: { id } })
    if (!paymentProof) return notFound('Payment proof not found')

    if (paymentProof.status !== 'PENDING') {
      return badRequest('Payment proof has already been processed')
    }

    const body = await request.json()
    const { adminNote } = body

    const updated = await db.paymentProof.update({
      where: { id },
      data: {
        status: 'APPROVED',
        adminId: admin.id,
        adminNote: adminNote || null,
      },
    })

    await db.courseEnrollment.upsert({
      where: {
        userId_courseId: {
          userId: paymentProof.userId,
          courseId: paymentProof.courseId,
        },
      },
      update: { status: 'APPROVED' },
      create: {
        userId: paymentProof.userId,
        courseId: paymentProof.courseId,
        status: 'APPROVED',
      },
    })

    return NextResponse.json({ paymentProof: updated })
  } catch (error) {
    console.error('Payment proof approve error:', error)
    return serverError('Failed to approve payment proof')
  }
}
