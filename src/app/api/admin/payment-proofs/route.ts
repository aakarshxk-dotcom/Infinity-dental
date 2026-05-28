import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit
    const status = searchParams.get('status')

    const where: any = {}
    if (status) where.status = status

    const [paymentProofs, total] = await Promise.all([
      db.paymentProof.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          course: { select: { id: true, title: true, slug: true, price: true } },
        },
      }),
      db.paymentProof.count({ where }),
    ])

    return NextResponse.json({ paymentProofs, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error('Payment proofs list error:', error)
    return serverError('Failed to fetch payment proofs')
  }
}
