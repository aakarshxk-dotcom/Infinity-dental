import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { serverError } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession()
    if (!session?.user?.email) {
      return NextResponse.json({ enrollments: [] })
    }

    const user = await db.user.findUnique({
      where: { email: session.user.email },
      include: {
        enrollments: {
          include: {
            course: {
              select: { id: true, title: true, slug: true, thumbnailUrl: true, price: true },
            },
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ enrollments: [] })
    }

    return NextResponse.json({ enrollments: user.enrollments })
  } catch (error) {
    console.error('Enrollments error:', error)
    return serverError('Failed to fetch enrollments')
  }
}