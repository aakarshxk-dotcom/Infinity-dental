'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Users, CalendarCheck, IndianRupee, Clock, AlertTriangle, Plus,
  UserPlus, Receipt, Bell, Info, CheckCircle2, AlertCircle, Siren, ArrowRight, Activity,
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useAdminStore } from '@/lib/admin-store'
import { toast } from 'sonner'

// ─── Types ────────────────────────────────────────────────────────────────────

interface DashboardStats {
  totalPatients: number
  totalAppointments: number
  todayAppointments: number
  upcomingTreatments: number
  totalRevenue: string
  monthlyRevenue: string
  pendingAppointments: number
  completedToday: number
  emergencyCount: number
}

interface RecentBooking {
  id: string
  patientName: string
  service: string
  date: string
  timeSlot: string
  status: string
  isEmergency: boolean
}

interface NotificationItem {
  id: string
  title: string
  message: string
  type: string
  isRead: boolean
  createdAt: string
}

interface RevenueChartPoint {
  month: string
  revenue: string
}

interface DashboardData {
  totalPatients: number
  totalAppointments: number
  todayAppointments: number
  upcomingTreatments: number
  totalRevenue: string
  monthlyRevenue: string
  pendingAppointments: number
  completedToday: number
  emergencyCount: number
  recentBookings: RecentBooking[]
  notifications: NotificationItem[]
  revenueChart: RevenueChartPoint[]
}

// ─── Animation Variants ───────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
} as const

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getCurrentGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatCurrency(value: string | number): string {
  const num = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(num)) return '₹0'
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

function formatShortCurrency(value: number): string {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`
  if (value >= 1000) return `₹${(value / 1000).toFixed(0)}k`
  return `₹${value}`
}

function timeAgo(dateStr: string): string {
  try {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    const diffDays = Math.floor(diffHours / 24)
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
  } catch {
    return ''
  }
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { className: string; label: string }> = {
    PENDING: { className: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-100 border-yellow-200', label: 'Pending' },
    CONFIRMED: { className: 'bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200', label: 'Confirmed' },
    COMPLETED: { className: 'bg-green-100 text-green-700 hover:bg-green-100 border-green-200', label: 'Completed' },
    CANCELLED: { className: 'bg-red-100 text-red-700 hover:bg-red-100 border-red-200', label: 'Cancelled' },
    IN_PROGRESS: { className: 'bg-purple-100 text-purple-700 hover:bg-purple-100 border-purple-200', label: 'In Progress' },
    NO_SHOW: { className: 'bg-gray-100 text-gray-600 hover:bg-gray-100 border-gray-200', label: 'No Show' },
  }
  const { className, label } = config[status] || config.PENDING
  return (
    <Badge variant="outline" className={`text-xs font-medium ${className}`}>
      {label}
    </Badge>
  )
}

// ─── Notification Icon ────────────────────────────────────────────────────────

function NotificationIcon({ type }: { type: string }) {
  switch (type) {
    case 'success':
      return <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
    case 'warning':
      return <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
    case 'emergency':
      return <Siren className="h-4 w-4 text-red-500 shrink-0" />
    default:
      return <Info className="h-4 w-4 text-blue-500 shrink-0" />
  }
}

// ─── Loading Skeletons ────────────────────────────────────────────────────────

function StatCardSkeleton() {
  return (
    <Card className="bg-white border-slate-200">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-12 w-12 rounded-xl" />
        </div>
        <div className="mt-4 space-y-2">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-4 w-32" />
        </div>
      </CardContent>
    </Card>
  )
}

function ChartSkeleton() {
  return (
    <Card className="bg-white border-slate-200">
      <CardHeader>
        <Skeleton className="h-5 w-36" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-64 w-full rounded-lg" />
      </CardContent>
    </Card>
  )
}

function TableSkeleton() {
  return (
    <Card className="bg-white border-slate-200">
      <CardHeader>
        <Skeleton className="h-5 w-36" />
      </CardHeader>
      <CardContent className="p-0">
        <div className="space-y-0">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-6 py-3 border-b border-slate-100 last:border-b-0">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-20 hidden md:block" />
              <Skeleton className="h-4 w-16 hidden sm:block" />
              <Skeleton className="h-5 w-20 ml-auto" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Custom Chart Tooltip ─────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-sm">
      <p className="text-slate-500 mb-1">{label}</p>
      <p className="font-semibold text-slate-900">{formatCurrency(payload[0].value)}</p>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { setView } = useAdminStore()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDashboard = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch('/api/admin/dashboard')
      if (!res.ok) {
        throw new Error('Failed to fetch dashboard data')
      }
      const json = await res.json()
      setData(json)
    } catch (err) {
      console.error('Dashboard fetch error:', err)
      setError('Unable to load dashboard data. Please try again.')
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
  }, [])

  // ─── Derived state ───────────────────────────────────────────────────────

  const stats: DashboardStats = data
    ? {
        totalPatients: data.totalPatients ?? 0,
        totalAppointments: data.totalAppointments ?? 0,
        todayAppointments: data.todayAppointments ?? 0,
        upcomingTreatments: data.upcomingTreatments ?? 0,
        totalRevenue: data.totalRevenue ?? '0',
        monthlyRevenue: data.monthlyRevenue ?? '0',
        pendingAppointments: data.pendingAppointments ?? 0,
        completedToday: data.completedToday ?? 0,
        emergencyCount: data.emergencyCount ?? 0,
      }
    : {
        totalPatients: 0,
        totalAppointments: 0,
        todayAppointments: 0,
        upcomingTreatments: 0,
        totalRevenue: '0',
        monthlyRevenue: '0',
        pendingAppointments: 0,
        completedToday: 0,
        emergencyCount: 0,
      }

  const recentBookings: RecentBooking[] = data?.recentBookings ?? []
  const notifications: NotificationItem[] = data?.notifications ?? []
  const revenueChart: RevenueChartPoint[] = data?.revenueChart?.length
    ? data.revenueChart
    : [
        { month: 'Jan', revenue: '0' },
        { month: 'Feb', revenue: '0' },
        { month: 'Mar', revenue: '0' },
        { month: 'Apr', revenue: '0' },
        { month: 'May', revenue: '0' },
        { month: 'Jun', revenue: '0' },
      ]

  const chartData = revenueChart.map((d) => ({ ...d, revenue: Number(d.revenue) }))

  // ─── Stat Cards Config ───────────────────────────────────────────────────

  const statCards = [
    {
      title: 'Total Patients',
      value: stats.totalPatients.toLocaleString('en-IN'),
      icon: Users,
      lightColor: 'bg-blue-50',
      iconColor: 'text-blue-600',
      borderColor: 'border-blue-100',
    },
    {
      title: "Today's Appointments",
      value: stats.todayAppointments.toString(),
      icon: CalendarCheck,
      lightColor: 'bg-sky-50',
      iconColor: 'text-sky-600',
      borderColor: 'border-sky-100',
    },
    {
      title: 'Revenue',
      value: formatCurrency(stats.totalRevenue),
      subtitle: `This month: ${formatCurrency(stats.monthlyRevenue)}`,
      icon: IndianRupee,
      lightColor: 'bg-green-50',
      iconColor: 'text-green-600',
      borderColor: 'border-green-100',
    },
    {
      title: 'Pending Appointments',
      value: stats.pendingAppointments.toString(),
      icon: Clock,
      lightColor: 'bg-orange-50',
      iconColor: 'text-orange-600',
      borderColor: 'border-orange-100',
    },
  ]

  // ─── Quick Actions Config ────────────────────────────────────────────────

  const quickActions = [
    {
      label: 'Add Patient',
      icon: UserPlus,
      color: 'bg-blue-600 hover:bg-blue-700 text-white',
      onClick: () => {
        setView('patients')
        toast.info('Navigating to Patients')
      },
    },
    {
      label: 'New Appointment',
      icon: CalendarCheck,
      color: 'bg-sky-600 hover:bg-sky-700 text-white',
      onClick: () => {
        setView('appointments')
        toast.info('Navigating to Appointments')
      },
    },
    {
      label: 'Generate Bill',
      icon: Receipt,
      color: 'bg-green-600 hover:bg-green-700 text-white',
      onClick: () => {
        setView('billing')
        toast.info('Navigating to Billing')
      },
    },
  ]

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* ─── Welcome Banner ──────────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <Card className="border-slate-200 bg-gradient-to-r from-slate-50 to-white overflow-hidden relative">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {getCurrentGreeting()}, Dr. Dubey!
                </h1>
                <p className="text-slate-500 mt-1 text-sm">
                  {formatDate(new Date())}
                </p>
                {stats.completedToday > 0 && (
                  <p className="text-sm text-green-600 mt-2 font-medium">
                    ✓ {stats.completedToday} appointment{stats.completedToday > 1 ? 's' : ''} completed today
                  </p>
                )}
              </div>
              <Button
                onClick={() => setView('appointments')}
                className="bg-blue-600 hover:bg-blue-700 text-white shrink-0"
              >
                <Plus className="h-4 w-4 mr-2" />
                New Appointment
              </Button>
            </div>
          </CardContent>
          {/* Decorative element */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 right-24 w-20 h-20 bg-indigo-500/5 rounded-full translate-y-1/2" />
        </Card>
      </motion.div>

      {/* ─── Emergency Appointments Alert ─────────────────────────────────── */}
      {!loading && stats.emergencyCount > 0 && (
        <motion.div variants={itemVariants}>
          <Card className="border-red-200 bg-gradient-to-r from-red-50 to-red-50/50 shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-red-800 text-sm">Emergency Appointments</p>
                <p className="text-sm text-red-600 truncate">
                  {stats.emergencyCount} emergency case{stats.emergencyCount > 1 ? 's' : ''} need immediate attention
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="border-red-300 text-red-700 hover:bg-red-100 hover:text-red-800 shrink-0"
                onClick={() => setView('appointments')}
              >
                View All
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ─── Stat Cards ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <motion.div key={i} variants={itemVariants}>
                <StatCardSkeleton />
              </motion.div>
            ))
          : statCards.map((stat) => {
              const Icon = stat.icon
              return (
                <motion.div key={stat.title} variants={itemVariants}>
                  <Card
                    className={`bg-white border ${stat.borderColor} hover:shadow-md transition-all duration-200 cursor-default`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div
                          className={`w-12 h-12 rounded-xl ${stat.lightColor} flex items-center justify-center`}
                        >
                          <Icon className={`h-5 w-5 ${stat.iconColor}`} />
                        </div>
                        <Activity className="h-4 w-4 text-slate-300" />
                      </div>
                      <div className="mt-4">
                        <p className="text-2xl font-bold text-slate-900">
                          {stat.value}
                        </p>
                        <p className="text-sm text-slate-500 mt-0.5">
                          {stat.title}
                        </p>
                        {stat.subtitle && (
                          <p className="text-xs text-slate-400 mt-1">
                            {stat.subtitle}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
      </div>

      {/* ─── Revenue Chart + Quick Actions ───────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          {loading ? (
            <ChartSkeleton />
          ) : (
            <Card className="bg-white border-slate-200">
              <CardHeader>
                <CardTitle className="text-lg text-slate-900">
                  Revenue Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                    >
                      <defs>
                        <linearGradient
                          id="revenueGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#3B82F6"
                            stopOpacity={0.15}
                          />
                          <stop
                            offset="95%"
                            stopColor="#3B82F6"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e2e8f0"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="month"
                        stroke="#94a3b8"
                        fontSize={12}
                        tickLine={false}
                        axisLine={{ stroke: '#e2e8f0' }}
                      />
                      <YAxis
                        stroke="#94a3b8"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v) => formatShortCurrency(v)}
                        width={60}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#3B82F6"
                        strokeWidth={2.5}
                        dot={{ fill: '#3B82F6', r: 4, strokeWidth: 2, stroke: '#fff' }}
                        activeDot={{ r: 6, stroke: '#3B82F6', strokeWidth: 2, fill: '#fff' }}
                        fill="url(#revenueGradient)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                {/* Chart empty state */}
                {chartData.every((d) => d.revenue === 0) && (
                  <div className="text-center py-4">
                    <p className="text-sm text-slate-400">
                      No revenue data yet. Data will appear as bills are paid.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </motion.div>

        {/* Quick Actions + Notifications (sidebar) */}
        <motion.div variants={itemVariants} className="space-y-6">
          {/* Quick Actions */}
          <Card className="bg-white border-slate-200">
            <CardHeader>
              <CardTitle className="text-lg text-slate-900">
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {quickActions.map((action) => {
                const Icon = action.icon
                return (
                  <Button
                    key={action.label}
                    className={`w-full justify-start gap-3 h-11 ${action.color}`}
                    onClick={action.onClick}
                  >
                    <Icon className="h-4 w-4" />
                    {action.label}
                    <ArrowRight className="h-3.5 w-3.5 ml-auto" />
                  </Button>
                )
              })}
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card className="bg-white border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-lg text-slate-900">
                Notifications
              </CardTitle>
              {!loading && notifications.length > 0 && (
                <Badge variant="secondary" className="bg-slate-100 text-slate-600 text-xs">
                  {notifications.filter((n) => !n.isRead).length} new
                </Badge>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="px-6 pb-4 space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <Skeleton className="h-4 w-4 rounded-full shrink-0 mt-0.5" />
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-3.5 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : notifications.length === 0 ? (
                <div className="px-6 pb-6 text-center">
                  <Bell className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm text-slate-400">No notifications yet</p>
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`flex items-start gap-3 px-6 py-3 border-b border-slate-50 last:border-b-0 hover:bg-slate-50/50 transition-colors ${
                        !notif.isRead ? 'bg-blue-50/30' : ''
                      }`}
                    >
                      <div className="mt-0.5">
                        <NotificationIcon type={notif.type} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm truncate ${!notif.isRead ? 'font-semibold text-slate-800' : 'text-slate-700'}`}>
                          {notif.title}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">
                          {notif.message}
                        </p>
                        <p className="text-[10px] text-slate-300 mt-1">
                          {timeAgo(notif.createdAt)}
                        </p>
                      </div>
                      {!notif.isRead && (
                        <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1.5" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ─── Recent Bookings ─────────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        {loading ? (
          <TableSkeleton />
        ) : (
          <Card className="bg-white border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg text-slate-900">
                Recent Bookings
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                className="text-slate-600 border-slate-200 hover:bg-slate-50"
                onClick={() => setView('appointments')}
              >
                View All
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {recentBookings.length === 0 ? (
                <div className="text-center py-10">
                  <CalendarCheck className="h-10 w-10 mx-auto text-slate-300 mb-3" />
                  <p className="text-sm text-slate-400">
                    No recent bookings found
                  </p>
                  <p className="text-xs text-slate-300 mt-1">
                    New appointments will appear here
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-slate-100 hover:bg-transparent">
                        <TableHead className="text-slate-500 font-medium">
                          Patient
                        </TableHead>
                        <TableHead className="text-slate-500 font-medium">
                          Service
                        </TableHead>
                        <TableHead className="text-slate-500 font-medium hidden md:table-cell">
                          Date
                        </TableHead>
                        <TableHead className="text-slate-500 font-medium hidden sm:table-cell">
                          Time
                        </TableHead>
                        <TableHead className="text-slate-500 font-medium text-right">
                          Status
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentBookings.map((apt) => (
                        <TableRow
                          key={apt.id}
                          className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors ${
                            apt.isEmergency ? 'bg-red-50/40' : ''
                          }`}
                        >
                          <TableCell className="font-medium text-slate-800">
                            <div className="flex items-center gap-2">
                              {apt.patientName}
                              {apt.isEmergency && (
                                <Badge className="bg-red-100 text-red-700 text-[10px] px-1.5 py-0 border-red-200">
                                  Emergency
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-slate-600 text-sm">
                            {apt.service}
                          </TableCell>
                          <TableCell className="text-slate-500 text-sm hidden md:table-cell">
                            {apt.date}
                          </TableCell>
                          <TableCell className="text-slate-500 text-sm hidden sm:table-cell">
                            {apt.timeSlot}
                          </TableCell>
                          <TableCell className="text-right">
                            <StatusBadge status={apt.status} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* ─── Error State ─────────────────────────────────────────────────── */}
      {!loading && error && (
        <motion.div variants={itemVariants}>
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-6 text-center">
              <AlertTriangle className="h-8 w-8 mx-auto text-red-400 mb-2" />
              <p className="text-red-700 font-medium text-sm">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 border-red-300 text-red-700 hover:bg-red-100"
                onClick={fetchDashboard}
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </motion.div>
  )
}
