import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, serverError } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const schedules = await db.doctorSchedule.findMany({ orderBy: { dayOfWeek: 'asc' } })

    return NextResponse.json({ schedules })
  } catch (error) {
    console.error('Schedule list error:', error)
    return serverError('Failed to fetch schedules')
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const body = await request.json()

    if (!body.schedules || !Array.isArray(body.schedules)) {
      return Response.json({ error: 'schedules array is required' }, { status: 400 })
    }

    for (const schedule of body.schedules) {
      if (schedule.id) {
        await db.doctorSchedule.update({
          where: { id: schedule.id },
          data: {
            dayOfWeek: schedule.dayOfWeek,
            startTime: schedule.startTime,
            endTime: schedule.endTime,
            isAvailable: schedule.isAvailable,
          },
        })
      } else {
        await db.doctorSchedule.create({
          data: {
            dayOfWeek: schedule.dayOfWeek,
            startTime: schedule.startTime,
            endTime: schedule.endTime,
            isAvailable: schedule.isAvailable !== undefined ? schedule.isAvailable : true,
          },
        })
      }
    }

    const schedules = await db.doctorSchedule.findMany({ orderBy: { dayOfWeek: 'asc' } })

    return NextResponse.json({ schedules })
  } catch (error) {
    console.error('Schedule update error:', error)
    return serverError('Failed to update schedules')
  }
}
