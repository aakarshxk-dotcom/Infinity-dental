import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { badRequest, notFound, serverError } from '@/lib/auth'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    const course = await db.course.findUnique({ where: { id } })
    if (!course || !course.isPublished) {
      return notFound('Course not found or not available')
    }

    const body = await request.json()
    const { userId, screenshotUrl, transactionId, upiId, notes } = body

    if (!userId) {
      return badRequest('userId is required')
    }

    if (!screenshotUrl && !transactionId) {
      return badRequest('Please upload a payment screenshot or provide a transaction ID')
    }

    const user = await db.user.findUnique({ where: { id: userId } })
    if (!user) {
      return badRequest('User not found')
    }

    const existingProof = await db.paymentProof.findFirst({
      where: { userId, courseId: id, status: 'PENDING' },
    })
    if (existingProof) {
      return badRequest('You already have a pending payment proof for this course')
    }

    const existingEnrollment = await db.courseEnrollment.findUnique({
      where: { userId_courseId: { userId, courseId: id } },
    })
    if (existingEnrollment?.status === 'APPROVED') {
      return badRequest('You are already enrolled in this course')
    }

    const paymentProof = await db.paymentProof.create({
      data: {
        userId,
        courseId: id,
        screenshotUrl: screenshotUrl || '',
        transactionId: transactionId || null,
        upiId: upiId || null,
        notes: notes || null,
      },
    })

    return NextResponse.json({ paymentProof }, { status: 201 })
  } catch (error) {
    console.error('Course purchase error:', error)
    return serverError('Failed to submit payment proof')
  }
}
