import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, unauthorized, serverError } from '@/lib/auth'

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request as any)
    if (!user) return unauthorized()

    const today = new Date().toISOString().split('T')[0]
    const currentMonth = new Date().getMonth()

    const [
      totalPatients,
      totalAppointments,
      totalServices,
      pendingAppointments,
      todayAppointments,
      completedToday,
      emergencyCount,
      bills,
      notifications,
      recentAppointments,
    ] = await Promise.all([
      db.patient.count(),
      db.appointment.count(),
      db.service.count({ where: { isActive: true } }),
      db.appointment.count({ where: { status: 'PENDING' } }),
      db.appointment.count({ where: { date: today } }),
      db.appointment.count({ where: { status: 'COMPLETED', date: today } }),
      db.appointment.count({ where: { isEmergency: true, date: today } }),
      db.bill.findMany(),
      db.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 10 }),
      db.appointment.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
    ])

    const totalRevenue = bills.reduce((sum, b) => sum + parseFloat(b.total || '0'), 0)
    const monthlyBills = bills.filter((b) => {
      const d = new Date(b.createdAt)
      return d.getMonth() === currentMonth && d.getFullYear() === new Date().getFullYear()
    })
    const monthlyRevenue = monthlyBills.reduce((sum, b) => sum + parseFloat(b.total || '0'), 0)

    const revenueChart = months.map((month, i) => {
      const revenue = bills
        .filter((b) => new Date(b.createdAt).getMonth() === i)
        .reduce((sum, b) => sum + parseFloat(b.total || '0'), 0)
      return { month, revenue: revenue.toString() }
    })

    const recentBookings = recentAppointments.map((a) => ({
      id: a.id,
      patientName: a.patientName,
      service: a.service,
      date: a.date,
      timeSlot: a.timeSlot,
      status: a.status,
      isEmergency: a.isEmergency,
    }))

    return NextResponse.json({
      totalPatients,
      totalAppointments,
      todayAppointments,
      upcomingTreatments: totalServices,
      totalRevenue: totalRevenue.toString(),
      monthlyRevenue: monthlyRevenue.toString(),
      pendingAppointments,
      completedToday,
      emergencyCount,
      recentBookings,
      notifications,
      revenueChart,
    })
  } catch (error) {
    console.error('Dashboard error:', error)
    return serverError('Failed to fetch dashboard data')
  }
}
