'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LogOut,
  Video,
  ClipboardList,
  CalendarDays,
  User,
  ChevronRight,
  Clock,
  Bell,
  BellRing,
  ImageIcon,
  CheckCheck,
} from 'lucide-react'
import { useConsultationStore, type LiveSession } from '@/lib/consultation-store'
import { consultationFetch } from '@/lib/consultation-api'
import { LogoIcon } from '@/components/logo'
import { PatientAuth } from '@/components/consultation/patient-auth'
import { PatientRequestForm } from '@/components/consultation/patient-request-form'
import { PatientStatus } from '@/components/consultation/patient-status'
import { PatientVideoRoom } from '@/components/consultation/patient-video-room'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

type PortalView = 'request' | 'status' | 'sessions' | 'appointments' | 'video'

interface Appointment {
  id: string
  patientName: string
  service: string
  date: string
  timeSlot: string
  status: string
  notes?: string | null
}

interface PatientNotification {
  id: string
  title: string
  message: string
  type: string
  isRead: boolean
  actionUrl?: string | null
  createdAt: string
}

export default function PatientPortal() {
  const {
    consultationUser,
    isAuthenticated,
    currentSession,
    sessionStatus,
    logout,
    setSession,
    setSessionStatus,
  } = useConsultationStore()

  const [activeView, setActiveView] = useState<PortalView>('request')
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [appointmentsLoading, setAppointmentsLoading] = useState(false)

  // Notifications state
  const [notifications, setNotifications] = useState<PatientNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  // Upcoming sessions state
  const [upcomingSessions, setUpcomingSessions] = useState<LiveSession[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(false)

  // ── ALL HOOKS MUST BE CALLED BEFORE ANY CONDITIONAL RETURNS ──────────────

  // ── Fetch notifications ───────────────────────────────────────────────────

  const fetchNotifications = useCallback(async () => {
    if (!consultationUser?.id) return
    try {
      const res = await consultationFetch('/api/consultation/notifications')
      const data = await res.json()
      if (data.success) {
        setNotifications(data.data)
        setUnreadCount(data.unreadCount)
      }
    } catch {
      // Silently fail
    }
  }, [consultationUser?.id])

  // ── Fetch upcoming sessions ───────────────────────────────────────────────

  const fetchUpcomingSessions = useCallback(async () => {
    if (!consultationUser?.id) return
    setSessionsLoading(true)
    try {
      const res = await consultationFetch('/api/consultation/my-sessions')
      const data = await res.json()
      if (data.success) {
        const active = data.data.filter(
          (s: LiveSession) => s.status === 'waiting' || s.status === 'live'
        )
        setUpcomingSessions(active)
      }
    } catch {
      // Silently fail
    } finally {
      setSessionsLoading(false)
    }
  }, [consultationUser?.id])

  // ── Initial data fetch ────────────────────────────────────────────────────

  useEffect(() => {
    fetchNotifications()
    fetchUpcomingSessions()
  }, [fetchNotifications, fetchUpcomingSessions])

  // ── Poll notifications every 30 seconds ───────────────────────────────────

  useEffect(() => {
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  // ── If in video room mode, render the video room ──────────────────────────

  const isInVideoRoom = activeView === 'video' && activeSessionId

  if (isInVideoRoom) {
    return (
      <PatientVideoRoom
        sessionId={activeSessionId}
        onLeave={() => {
          setActiveSessionId(null)
          setActiveView('status')
        }}
      />
    )
  }

  // ── If not authenticated, show auth form ──────────────────────────────────

  if (!isAuthenticated || !consultationUser) {
    return <PatientAuth />
  }

  // ── Handle join live - connect to signaling server first ─────────────────

  const handleJoinLive = async (sessionId: string) => {
    // Fetch session details first to get the roomId
    try {
      const res = await consultationFetch(`/api/consultation/sessions?userId=${consultationUser.id}`)
      const data = await res.json()

      if (data.success) {
        const session = data.data.find((s: LiveSession) => s.id === sessionId)
        if (session) {
          setSession(session)
          setSessionStatus(session.status as 'waiting' | 'live' | 'idle' | 'ended')
        }
      }
    } catch {
      // Continue even if session details fetch fails
    }

    setActiveSessionId(sessionId)
    setActiveView('video')
  }

  // ── Fetch appointments ────────────────────────────────────────────────────

  const fetchAppointments = async () => {
    if (!consultationUser?.id) return
    setAppointmentsLoading(true)
    try {
      const res = await consultationFetch(`/api/consultation/appointments?userId=${consultationUser.id}`)
      const data = await res.json()
      if (data.success) {
        setAppointments(data.data)
      }
    } catch {
      // Silently fail - appointments are secondary
    } finally {
      setAppointmentsLoading(false)
    }
  }

  // ── Mark all notifications as read ────────────────────────────────────────

  const markAllAsRead = async () => {
    if (!consultationUser?.id) return
    try {
      for (const n of notifications.filter(n => !n.isRead)) {
        await consultationFetch(`/api/consultation/notifications?id=${n.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ isRead: true }),
        })
      }
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
      setUnreadCount(0)
    } catch {
      // Silently fail
    }
  }

  // ── Handle tab change ─────────────────────────────────────────────────────

  const handleTabChange = (value: string) => {
    const view = value as PortalView
    setActiveView(view)
    if (view === 'appointments') {
      fetchAppointments()
    } else if (view === 'sessions') {
      fetchUpcomingSessions()
    }
  }

  // ── Get user initials ─────────────────────────────────────────────────────

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    } catch {
      return dateStr
    }
  }

  const formatNotificationTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr)
      const now = new Date()
      const diffMs = now.getTime() - date.getTime()
      const diffMins = Math.floor(diffMs / 60000)
      const diffHours = Math.floor(diffMs / 3600000)
      const diffDays = Math.floor(diffMs / 86400000)

      if (diffMins < 1) return 'Just now'
      if (diffMins < 60) return `${diffMins}m ago`
      if (diffHours < 24) return `${diffHours}h ago`
      if (diffDays < 7) return `${diffDays}d ago`
      return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    } catch {
      return dateStr
    }
  }

  const formatSessionDate = (dateStr: string | undefined) => {
    if (!dateStr) return 'Not scheduled'
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'live_session':
        return <Video className="size-4 text-red-500" />
      case 'session_scheduled':
        return <CalendarDays className="size-4 text-blue-500" />
      case 'emergency':
        return <BellRing className="size-4 text-red-500" />
      default:
        return <Bell className="size-4 text-muted-foreground" />
    }
  }

  const getSessionStatusBadge = (status: string) => {
    switch (status) {
      case 'live':
        return (
          <Badge className="bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-400 gap-1">
            <div className="size-2 rounded-full bg-red-500 animate-pulse" />
            LIVE
          </Badge>
        )
      case 'waiting':
        return (
          <Badge className="border-yellow-500/50 text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 gap-1">
            <Clock className="size-3" />
            Upcoming
          </Badge>
        )
      case 'ended':
        return (
          <Badge className="border-slate-500/50 text-slate-600 dark:text-slate-400 bg-slate-500/10 gap-1">
            Ended
          </Badge>
        )
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const appointmentStatusColors: Record<string, string> = {
    scheduled: 'border-yellow-500/50 text-yellow-600 dark:text-yellow-400 bg-yellow-500/10',
    confirmed: 'border-green-500/50 text-green-600 dark:text-green-400 bg-green-500/10',
    completed: 'border-blue-500/50 text-blue-600 dark:text-blue-400 bg-blue-500/10',
    cancelled: 'border-red-500/50 text-red-600 dark:text-red-400 bg-red-500/10',
  }

  // ── Main portal render ────────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* ── Top Bar ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <LogoIcon size={32} />
            <div>
              <h1 className="text-sm font-semibold gradient-text leading-none">Patient Portal</h1>
              <p className="text-[10px] text-muted-foreground">Live Consultation</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Session status badge */}
            {currentSession && sessionStatus === 'live' && (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/10 border border-green-500/20">
                <div className="size-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs font-medium text-green-600 dark:text-green-400">In Session</span>
              </div>
            )}

            {/* Notifications Bell */}
            <Popover open={notificationsOpen} onOpenChange={(open) => {
              setNotificationsOpen(open)
              if (open && unreadCount > 0) {
                markAllAsRead()
              }
            }}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  {unreadCount > 0 ? (
                    <BellRing className="size-4" />
                  ) : (
                    <Bell className="size-4" />
                  )}
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 size-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-medium">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between px-4 py-3 border-b">
                  <h3 className="font-semibold text-sm">Notifications</h3>
                  {unreadCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 text-xs text-primary hover:text-primary/80"
                      onClick={markAllAsRead}
                    >
                      <CheckCheck className="size-3 mr-1" />
                      Mark all read
                    </Button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center">
                      <Bell className="size-8 mx-auto text-muted-foreground/30 mb-2" />
                      <p className="text-xs text-muted-foreground">No notifications yet</p>
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`flex items-start gap-3 px-4 py-3 border-b last:border-b-0 hover:bg-muted/50 transition-colors ${
                          !notification.isRead ? 'bg-primary/5' : ''
                        }`}
                      >
                        <div className="shrink-0 mt-0.5">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm ${!notification.isRead ? 'font-medium' : 'text-foreground'}`}>
                            {notification.title}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                            {notification.message}
                          </p>
                          <p className="text-[10px] text-muted-foreground/70 mt-1">
                            {formatNotificationTime(notification.createdAt)}
                          </p>
                        </div>
                        {!notification.isRead && (
                          <div className="size-2 rounded-full bg-primary shrink-0 mt-1.5" />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 px-2">
                  <Avatar className="size-7">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {getUserInitials(consultationUser.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:inline text-sm">{consultationUser.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-medium">{consultationUser.name}</p>
                  <p className="text-xs text-muted-foreground">{consultationUser.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => logout()}
                  className="text-destructive focus:text-destructive gap-2"
                >
                  <LogOut className="size-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">
        <Tabs value={activeView} onValueChange={handleTabChange}>
          <TabsList className="w-full mb-6">
            <TabsTrigger value="request" className="flex-1 gap-1.5">
              <ClipboardList className="size-3.5" />
              <span className="hidden sm:inline">Request</span> Consultation
            </TabsTrigger>
            <TabsTrigger value="status" className="flex-1 gap-1.5">
              <Clock className="size-3.5" />
              My <span className="hidden sm:inline">Status</span>
            </TabsTrigger>
            <TabsTrigger value="sessions" className="flex-1 gap-1.5">
              <Video className="size-3.5" />
              <span className="hidden sm:inline">Upcoming</span>
              <span className="sm:hidden">Sessions</span>
              {upcomingSessions.length > 0 && (
                <span className="ml-1 size-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center">
                  {upcomingSessions.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="appointments" className="flex-1 gap-1.5">
              <CalendarDays className="size-3.5" />
              <span className="hidden sm:inline">Appointments</span>
              <span className="sm:hidden">Appts</span>
            </TabsTrigger>
          </TabsList>

          {/* ── Request Consultation Tab ──────────────────────────────────── */}
          <TabsContent value="request">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <PatientRequestForm
                onRequestSubmitted={() => {
                  setActiveView('status')
                }}
              />
            </motion.div>
          </TabsContent>

          {/* ── My Status Tab ─────────────────────────────────────────────── */}
          <TabsContent value="status">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <PatientStatus onJoinLive={handleJoinLive} />
            </motion.div>
          </TabsContent>

          {/* ── Upcoming Sessions Tab ─────────────────────────────────────── */}
          <TabsContent value="sessions">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="font-semibold flex items-center gap-2">
                        <Video className="size-5 text-primary" />
                        Upcoming Sessions
                      </h2>
                      <p className="text-sm text-muted-foreground mt-1">
                        Live sessions you&apos;re invited to
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={fetchUpcomingSessions}
                      className="gap-1.5"
                    >
                      <Clock className="size-3.5" />
                      Refresh
                    </Button>
                  </div>

                  {sessionsLoading ? (
                    <div className="space-y-3">
                      {[1, 2].map((i) => (
                        <div key={i} className="h-28 rounded-lg bg-muted animate-pulse" />
                      ))}
                    </div>
                  ) : upcomingSessions.length === 0 ? (
                    <div className="text-center py-12">
                      <Video className="size-12 mx-auto text-muted-foreground/30 mb-3" />
                      <h4 className="text-sm font-medium text-muted-foreground">No upcoming sessions</h4>
                      <p className="text-xs text-muted-foreground/70 mt-1">
                        When a dentist schedules a session with you, it will appear here
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-[600px] overflow-y-auto">
                      <AnimatePresence>
                        {upcomingSessions.map((session, index) => (
                          <motion.div
                            key={session.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2, delay: index * 0.05 }}
                            className="rounded-xl border border-border p-4 hover:border-primary/20 transition-colors"
                          >
                            <div className="flex gap-4">
                              {/* Thumbnail */}
                              <div className="w-24 h-24 sm:w-32 sm:h-24 rounded-lg overflow-hidden shrink-0 bg-muted">
                                {session.thumbnailUrl ? (
                                  <img
                                    src={session.thumbnailUrl}
                                    alt={session.title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                                    <ImageIcon className="size-8 text-primary/40" />
                                  </div>
                                )}
                              </div>

                              {/* Session Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                  {getSessionStatusBadge(session.status)}
                                  {session.isEmergency && (
                                    <Badge className="bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-400">
                                      Emergency
                                    </Badge>
                                  )}
                                </div>

                                <h3 className="font-medium text-base truncate">
                                  {session.title}
                                </h3>

                                {session.description && (
                                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                                    {session.description}
                                  </p>
                                )}

                                {session.scheduledAt && (
                                  <div className="flex items-center gap-1.5 mt-2 text-sm text-muted-foreground">
                                    <CalendarDays className="size-3.5" />
                                    {formatSessionDate(session.scheduledAt)}
                                  </div>
                                )}

                                <div className="flex items-center justify-between mt-3">
                                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                    {session.participantCount !== undefined && (
                                      <span className="flex items-center gap-1">
                                        <User className="size-3" />
                                        {session.participantCount} participant{session.participantCount !== 1 ? 's' : ''}
                                      </span>
                                    )}
                                    {session.host && (
                                      <span>Dr. {session.host.name}</span>
                                    )}
                                  </div>

                                  {session.status === 'live' ? (
                                    <Button
                                      size="sm"
                                      className="gap-1.5"
                                      onClick={() => handleJoinLive(session.id)}
                                    >
                                      <Video className="size-3.5" />
                                      Join Now
                                      <ChevronRight className="size-3" />
                                    </Button>
                                  ) : session.status === 'waiting' ? (
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                      <Clock className="size-3" />
                                      Not yet live
                                    </div>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* ── Appointments Tab ──────────────────────────────────────────── */}
          <TabsContent value="appointments">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="rounded-xl border border-border bg-card text-card-foreground shadow-sm">
                <div className="px-6 py-4 border-b border-border">
                  <h2 className="font-semibold flex items-center gap-2">
                    <CalendarDays className="size-5 text-primary" />
                    My Appointments
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Your scheduled video consultation appointments
                  </p>
                </div>

                <div className="p-6">
                  {appointmentsLoading ? (
                    <div className="space-y-3">
                      {[1, 2].map((i) => (
                        <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
                      ))}
                    </div>
                  ) : appointments.length === 0 ? (
                    <div className="text-center py-12">
                      <CalendarDays className="size-12 mx-auto text-muted-foreground/30 mb-3" />
                      <h4 className="text-sm font-medium text-muted-foreground">No appointments yet</h4>
                      <p className="text-xs text-muted-foreground/70 mt-1">
                        Your scheduled appointments will appear here
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {appointments.map((apt) => (
                        <div
                          key={apt.id}
                          className="flex items-center justify-between p-4 rounded-lg border border-border hover:border-primary/20 transition-colors"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`text-xs px-2 py-0.5 rounded-full border ${appointmentStatusColors[apt.status] || 'border-border'}`}>
                                {apt.status.charAt(0).toUpperCase() + apt.status.slice(1)}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {apt.timeSlot}
                              </span>
                            </div>
                            <p className="text-sm font-medium">{apt.service}</p>
                            <p className="text-xs text-muted-foreground">{formatDate(apt.date)}</p>
                          </div>

                          {apt.status === 'confirmed' && (
                            <Button
                              size="sm"
                              className="gap-1.5 shrink-0 ml-3"
                              onClick={() => handleJoinLive(apt.id)}
                            >
                              <Video className="size-3.5" />
                              Join
                              <ChevronRight className="size-3" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </TabsContent>
        </Tabs>
      </main>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="border-t border-border py-4 mt-auto">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} INFINITY INDIA Dental. Secure Patient Portal.
          </p>
        </div>
      </footer>
    </div>
  )
}
