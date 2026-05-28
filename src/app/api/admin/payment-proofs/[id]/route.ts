import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, notFound, serverError } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { id } = await params
    const paymentProof = await db.paymentProof.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true, slug: true, price: true } },
      },
    })
    if (!paymentProof) return notFound('Payment proof not found')

    return NextResponse.json({ paymentProof })
  } catch (error) {
    console.error('Payment proof get error:', error)
    return serverError('Failed to fetch payment proof')
  }
}
