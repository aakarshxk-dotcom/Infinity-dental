'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  User, Mail, Calendar, Clock, BookOpen, LogOut, Loader2, CircleDot,
  Shield, MessageSquare, ChevronRight, Activity, FileText
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function DashboardPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [appointments, setAppointments] = useState<any[]>([])
  const [loadingAppts, setLoadingAppts] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
      return
    }
    if (status !== 'authenticated') return
    fetch('/api/appointments')
      .then(r => r.json())
      .then(data => setAppointments(Array.isArray(data) ? data : data.appointments || []))
      .catch(() => {})
      .finally(() => setLoadingAppts(false))
  }, [status, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          <p className="text-slate-400 text-sm">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  const user = session?.user
  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'confirmed': return 'text-green-600 bg-green-50 border-green-200'
      case 'pending': return 'text-amber-600 bg-amber-50 border-amber-200'
      case 'completed': return 'text-blue-600 bg-blue-50 border-blue-200'
      case 'cancelled': return 'text-red-600 bg-red-50 border-red-200'
      default: return 'text-slate-600 bg-slate-50 border-slate-200'
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="relative pt-24 pb-12 px-4 bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.06]" />
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <Avatar className="w-20 h-20 border-4 border-white/20">
              <AvatarImage src={user?.image || ''} />
              <AvatarFallback className="text-2xl bg-blue-600 text-white">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-white">Welcome, {user?.name || 'User'}</h1>
              <p className="text-blue-200/70 flex items-center gap-2 mt-1">
                <Mail className="w-4 h-4" />
                {user?.email}
              </p>
            </div>
            <div className="flex gap-3">
              <Link href="/my-courses">
                <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
                  <BookOpen className="w-4 h-4 mr-2" />
                  My Courses
                </Button>
              </Link>
              <Button variant="destructive" onClick={() => signOut({ callbackUrl: '/' })}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8 px-4 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Appointments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-800">{appointments.length}</div>
              <p className="text-xs text-slate-400 mt-1">Total appointments</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Member Since</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-semibold text-slate-800">
                {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </div>
              <p className="text-xs text-slate-400 mt-1">INFINITY INDIA Dental</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Account</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">ID</div>
              <div>
                <div className="text-sm font-semibold text-slate-800">Active</div>
                <p className="text-xs text-slate-400">Patient account</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calendar className="w-5 h-5 text-blue-500" />
                Recent Appointments
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingAppts ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                </div>
              ) : appointments.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 text-sm">No appointments yet</p>
                  <Link href="/#contact" className="text-blue-600 text-sm font-medium hover:underline mt-2 inline-block">
                    Book an appointment
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {appointments.slice(0, 5).map((apt: any) => (
                    <div key={apt.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-800">{apt.service || 'Consultation'}</p>
                        <p className="text-xs text-slate-400">{apt.date} {apt.timeSlot}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        {apt.roomId && apt.status === 'CONFIRMED' && (
                          <Link
                            href={`/room/${apt.roomId}`}
                            className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors"
                          >
                            Join Room
                          </Link>
                        )}
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${getStatusColor(apt.status)}`}>
                          {apt.status || 'Pending'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="w-5 h-5 text-blue-500" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href="/#contact" className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-blue-50 hover:border-blue-200 transition-all group">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-blue-500" />
                  <div>
                    <p className="text-sm font-medium text-slate-800 group-hover:text-blue-700">Book Appointment</p>
                    <p className="text-xs text-slate-400">Schedule a dental visit</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500" />
              </Link>
              <Link href="/courses" className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-blue-50 hover:border-blue-200 transition-all group">
                <div className="flex items-center gap-3">
                  <BookOpen className="w-5 h-5 text-blue-500" />
                  <div>
                    <p className="text-sm font-medium text-slate-800 group-hover:text-blue-700">Browse Courses</p>
                    <p className="text-xs text-slate-400">Educational resources</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500" />
              </Link>
              <Link href="/smile-analyzer" className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-blue-50 hover:border-blue-200 transition-all group">
                <div className="flex items-center gap-3">
                  <Activity className="w-5 h-5 text-blue-500" />
                  <div>
                    <p className="text-sm font-medium text-slate-800 group-hover:text-blue-700">Smile Analyzer</p>
                    <p className="text-xs text-slate-400">AI-powered smile analysis</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500" />
              </Link>
              {(user as any)?.role === 'ADMIN' && (
                <Link href="/admin" className="flex items-center justify-between p-3 rounded-lg border border-amber-100 bg-amber-50/50 hover:bg-amber-100 transition-all group">
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-amber-600" />
                    <div>
                      <p className="text-sm font-medium text-amber-800">Admin Panel</p>
                      <p className="text-xs text-amber-600">Manage clinic operations</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-amber-400 group-hover:text-amber-600" />
                </Link>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}
