'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  Video,
  Users,
  FileText,
  Plus,
  Radio,
  CircleOff,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  X,
  MessageSquare,
  Calendar,
  Search,
  Upload,
  Shield,
  UserCheck,
  UserX,
  Phone,
  Mail,
  Eye,
  StopCircle,
  Play,
  Trash2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useConsultationStore, type LiveSession } from '@/lib/consultation-store'
import { useAdminStore } from '@/lib/admin-store'
import { consultationFetch } from '@/lib/consultation-api'
import { useSignaling } from '@/hooks/use-signaling'
import AdminVideoBroadcaster from '@/components/consultation/admin-video-broadcaster'
import AdminPatientQueue from '@/components/consultation/admin-patient-queue'
import AdminSessionChat from '@/components/consultation/admin-session-chat'
import AdminMedicalReport from '@/components/consultation/admin-medical-report'

// ─── Types ────────────────────────────────────────────────────────────────────

interface PatientUser {
  id: string
  name: string
  email: string
  phone: string
  age?: number | null
  gender?: string | null
  avatar?: string | null
  isApproved: boolean
  approvedAt?: string | null
  createdAt: string
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminLivePanel() {
  // ── Consultation Store ─────────────────────────────────────────────────
  const {
    consultationUser,
    currentSession,
    sessionStatus,
    participants,
    chatEnabled,
    isAuthenticated,
    setSession,
    setSessionStatus,
    setParticipants,
    setError,
    setUser,
  } = useConsultationStore()

  const { connect, createSession, endSession } = useSignaling()
  const adminUser = useAdminStore((s) => s.user)

  // ── Local State ────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState('dashboard')
  const [sessions, setSessions] = useState<LiveSession[]>([])
  const [isLoadingSessions, setIsLoadingSessions] = useState(false)
  const [patients, setPatients] = useState<PatientUser[]>([])
  const [isLoadingPatients, setIsLoadingPatients] = useState(false)

  // Go Live dialog
  const [showGoLiveDialog, setShowGoLiveDialog] = useState(false)
  const [selectedPatientIds, setSelectedPatientIds] = useState<string[]>([])
  const [patientSearch, setPatientSearch] = useState('')
  const [isCreatingSession, setIsCreatingSession] = useState(false)

  // Schedule dialog
  const [showScheduleDialog, setShowScheduleDialog] = useState(false)
  const [scheduleForm, setScheduleForm] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    thumbnailUrl: '',
    notes: '',
  })
  const [schedulePatientIds, setSchedulePatientIds] = useState<string[]>([])
  const [schedulePatientSearch, setSchedulePatientSearch] = useState('')
  const [isScheduling, setIsScheduling] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Patient management
  const [patientFilterSearch, setPatientFilterSearch] = useState('')

  // Live session view
  const [rightPanel, setRightPanel] = useState<'queue' | 'chat' | 'report'>('queue')

  // Auto-login state
  const [isAutoLoggingIn, setIsAutoLoggingIn] = useState(false)
  const [autoLoginError, setAutoLoginError] = useState<string | null>(null)

  // ── Auto-login admin to consultation system ────────────────────────────
  const autoLoginAdmin = useCallback(async () => {
    if (isAuthenticated && consultationUser?.role === 'admin') return
    if (!adminUser?.email) return

    setIsAutoLoggingIn(true)
    setAutoLoginError(null)

    try {
      const res = await consultationFetch('/api/consultation/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: adminUser.email,
          password: 'admin123', // Default password matching the main admin system
        }),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Auto-login failed')
      }

      setUser(json.data.user, json.data.token)
    } catch (err) {
      setAutoLoginError(err instanceof Error ? err.message : 'Auto-login failed')
    } finally {
      setIsAutoLoggingIn(false)
    }
  }, [isAuthenticated, consultationUser, adminUser, setUser])

  useEffect(() => {
    if (!isAuthenticated && adminUser) {
      autoLoginAdmin()
    }
  }, [isAuthenticated, adminUser, autoLoginAdmin])

  // ── Fetch sessions ─────────────────────────────────────────────────────
  const fetchSessions = useCallback(async () => {
    setIsLoadingSessions(true)
    try {
      const res = await consultationFetch('/api/consultation/sessions?status=waiting,live')
      if (res.ok) {
        const json = await res.json()
        if (json.success) {
          setSessions(json.data)
        }
      }
    } catch {
      // Silent
    } finally {
      setIsLoadingSessions(false)
    }
  }, [])

  // ── Fetch patients ─────────────────────────────────────────────────────
  const fetchPatients = useCallback(async (search?: string) => {
    setIsLoadingPatients(true)
    try {
      const url = search
        ? `/api/consultation/patients?approved=false&search=${encodeURIComponent(search)}`
        : '/api/consultation/patients?approved=false'
      const res = await consultationFetch(url)
      if (res.ok) {
        const json = await res.json()
        if (json.success) {
          setPatients(json.data)
        }
      }
    } catch {
      // Silent
    } finally {
      setIsLoadingPatients(false)
    }
  }, [])

  // ── Initial setup ──────────────────────────────────────────────────────
  useEffect(() => {
    if (isAuthenticated && consultationUser?.role === 'admin') {
      connect()
      fetchSessions()
      fetchPatients()
    }
  }, [isAuthenticated, consultationUser, connect, fetchSessions, fetchPatients])

  // ── Auto-refresh sessions every 30 seconds ─────────────────────────────
  useEffect(() => {
    if (!isAuthenticated) return
    const interval = setInterval(fetchSessions, 30000)
    return () => clearInterval(interval)
  }, [isAuthenticated, fetchSessions])

  // ── Auto-detect active session ─────────────────────────────────────────
  useEffect(() => {
    if (isAuthenticated && !currentSession) {
      const activeSession = sessions.find(
        (s) => s.status === 'live' || s.status === 'waiting'
      )
      if (activeSession) {
        setSession(activeSession)
        setSessionStatus(
          activeSession.status === 'live' ? 'live' : activeSession.status === 'waiting' ? 'waiting' : 'idle'
        )
      }
    }
  }, [sessions, isAuthenticated, currentSession, setSession, setSessionStatus])

  // ── Computed session lists ─────────────────────────────────────────────
  const upcomingSessions = sessions.filter(
    (s) => s.status === 'waiting' && s.scheduledAt && new Date(s.scheduledAt) > new Date()
  )
  const activeLiveSessions = sessions.filter((s) => s.status === 'live')

  // ── GO LIVE NOW handler ────────────────────────────────────────────────
  const handleGoLiveNow = useCallback(async () => {
    if (!consultationUser || selectedPatientIds.length === 0) return
    setIsCreatingSession(true)

    try {
      const res = await consultationFetch('/api/consultation/sessions', {
        method: 'POST',
        body: JSON.stringify({
          title: `Emergency Consultation - ${new Date().toLocaleString()}`,
          description: 'Emergency live consultation session',
          hostId: consultationUser.id,
          isEmergency: true,
          patientIds: selectedPatientIds,
        }),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to create session')
      }

      const session = json.data
      setSession(session)
      setSessionStatus('waiting')

      // Also emit via signaling
      createSession({
        title: session.title,
        description: session.description || undefined,
        maxParticipants: session.maxParticipants,
      })

      setShowGoLiveDialog(false)
      setSelectedPatientIds([])
      setPatientSearch('')
      fetchSessions()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start live session')
    } finally {
      setIsCreatingSession(false)
    }
  }, [consultationUser, selectedPatientIds, setSession, setSessionStatus, createSession, setError, fetchSessions])

  // ── Schedule Session handler ───────────────────────────────────────────
  const handleScheduleSession = useCallback(async () => {
    if (!consultationUser || !scheduleForm.title.trim()) return
    setIsScheduling(true)

    try {
      const scheduledAt = scheduleForm.date && scheduleForm.time
        ? new Date(`${scheduleForm.date}T${scheduleForm.time}`).toISOString()
        : undefined

      const res = await consultationFetch('/api/consultation/sessions', {
        method: 'POST',
        body: JSON.stringify({
          title: scheduleForm.title.trim(),
          description: scheduleForm.description.trim() || scheduleForm.notes.trim() || undefined,
          hostId: consultationUser.id,
          scheduledAt,
          thumbnailUrl: scheduleForm.thumbnailUrl || undefined,
          isEmergency: false,
          patientIds: schedulePatientIds,
        }),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to schedule session')
      }

      setShowScheduleDialog(false)
      setScheduleForm({ title: '', description: '', date: '', time: '', thumbnailUrl: '', notes: '' })
      setSchedulePatientIds([])
      setSchedulePatientSearch('')
      fetchSessions()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to schedule session')
    } finally {
      setIsScheduling(false)
    }
  }, [consultationUser, scheduleForm, schedulePatientIds, setError, fetchSessions])

  // ── Thumbnail upload handler ───────────────────────────────────────────
  const handleThumbnailUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const token = useConsultationStore.getState().consultationToken
      const res = await fetch('/api/consultation/upload', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      })

      const json = await res.json()
      if (json.success) {
        setScheduleForm((prev) => ({ ...prev, thumbnailUrl: json.data.url }))
      }
    } catch {
      // Silent
    } finally {
      setIsUploading(false)
    }
  }, [])

  // ── Start Now handler (for scheduled sessions) ─────────────────────────
  const handleStartNow = useCallback(async (session: LiveSession) => {
    try {
      const res = await consultationFetch(`/api/consultation/session/${session.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'live' }),
      })

      if (res.ok) {
        setSession(session)
        setSessionStatus('waiting')
        fetchSessions()
      }
    } catch {
      setError('Failed to start session')
    }
  }, [setSession, setSessionStatus, setError, fetchSessions])

  // ── Cancel Session handler ─────────────────────────────────────────────
  const handleCancelSession = useCallback(async (sessionId: string) => {
    try {
      const res = await consultationFetch(`/api/consultation/session/${sessionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ cancelled: true }),
      })

      if (res.ok) {
        fetchSessions()
      }
    } catch {
      setError('Failed to cancel session')
    }
  }, [setError, fetchSessions])

  // ── End Session handler ────────────────────────────────────────────────
  const handleEndSession = useCallback(async () => {
    if (!currentSession) return

    try {
      const res = await consultationFetch(`/api/consultation/session/${currentSession.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'ended' }),
      })

      if (res.ok) {
        endSession({ sessionId: currentSession.id })
        setSessionStatus('ended')
        fetchSessions()
      }
    } catch {
      setError('Failed to end session')
    }
  }, [currentSession, endSession, setSessionStatus, setError, fetchSessions])

  // ── Go Live (from waiting to live) handler ─────────────────────────────
  const handleGoLive = useCallback(async () => {
    if (!currentSession) return

    try {
      const res = await consultationFetch(`/api/consultation/session/${currentSession.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'live' }),
      })

      if (res.ok) {
        setSessionStatus('live')
        fetchSessions()
      }
    } catch {
      setError('Failed to go live')
    }
  }, [currentSession, setSessionStatus, setError, fetchSessions])

  // ── Toggle patient approval ────────────────────────────────────────────
  const handleToggleApproval = useCallback(async (userId: string, isApproved: boolean) => {
    try {
      await consultationFetch('/api/consultation/patients', {
        method: 'PATCH',
        body: JSON.stringify({ userId, isApproved }),
      })
      fetchPatients(patientFilterSearch)
    } catch {
      // Silent
    }
  }, [fetchPatients, patientFilterSearch])

  // ── Session participants for medical report ────────────────────────────
  const approvedParticipants = participants
    .filter((p) => p.status === 'approved')
    .map((p) => ({ userId: p.userId, name: p.name }))

  // ── Status helpers ─────────────────────────────────────────────────────
  const statusBadgeColors: Record<string, string> = {
    idle: 'bg-slate-100 text-slate-700',
    waiting: 'bg-amber-100 text-amber-700',
    live: 'bg-red-100 text-red-700',
    ended: 'bg-slate-100 text-slate-600',
  }

  const formatDuration = (startedAt?: string) => {
    if (!startedAt) return '0m'
    const diff = Date.now() - new Date(startedAt).getTime()
    const mins = Math.floor(diff / 60000)
    const hrs = Math.floor(mins / 60)
    if (hrs > 0) return `${hrs}h ${mins % 60}m`
    return `${mins}m`
  }

  // ── Filtered patients for selection ────────────────────────────────────
  const filteredApprovedPatients = patients
    .filter((p) => p.isApproved)
    .filter((p) =>
      !patientSearch ||
      p.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.email.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.phone.includes(patientSearch)
    )

  const filteredSchedulePatients = patients
    .filter((p) => p.isApproved)
    .filter((p) =>
      !schedulePatientSearch ||
      p.name.toLowerCase().includes(schedulePatientSearch.toLowerCase()) ||
      p.email.toLowerCase().includes(schedulePatientSearch.toLowerCase()) ||
      p.phone.includes(schedulePatientSearch)
    )

  const filteredManagePatients = patients
    .filter((p) =>
      !patientFilterSearch ||
      p.name.toLowerCase().includes(patientFilterSearch.toLowerCase()) ||
      p.email.toLowerCase().includes(patientFilterSearch.toLowerCase()) ||
      p.phone.includes(patientFilterSearch)
    )

  // ═══════════════════════════════════════════════════════════════════════
  // ─── AUTO-LOGIN LOADING STATE ───────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════

  if (isAutoLoggingIn) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Connecting to consultation system...</p>
        </div>
      </div>
    )
  }

  if (autoLoginError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="border-slate-200 bg-white max-w-md w-full">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-900 mb-1">Connection Error</h3>
            <p className="text-sm text-slate-500 mb-4">{autoLoginError}</p>
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white"
              onClick={autoLoginAdmin}
            >
              Retry Connection
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!isAuthenticated || consultationUser?.role !== 'admin') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="border-slate-200 bg-white max-w-md w-full">
          <CardContent className="p-6 text-center">
            <Shield className="h-10 w-10 text-slate-400 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-900 mb-1">Admin Access Required</h3>
            <p className="text-sm text-slate-500">Please log in to the admin panel to access live consultations.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ─── LIVE SESSION VIEW (when admin is in an active session) ─────────────
  // ═══════════════════════════════════════════════════════════════════════

  if (currentSession && (sessionStatus === 'waiting' || sessionStatus === 'live' || sessionStatus === 'ended')) {
    return (
      <div className="flex flex-col h-full">
        {/* Session header bar */}
        <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <Badge
              variant="outline"
              className={`text-xs ${statusBadgeColors[sessionStatus]}`}
            >
              {sessionStatus === 'live' && <Radio className="h-3 w-3 mr-1 animate-pulse" />}
              {sessionStatus === 'waiting' && <Clock className="h-3 w-3 mr-1" />}
              {sessionStatus === 'ended' && <CircleOff className="h-3 w-3 mr-1" />}
              {sessionStatus.charAt(0).toUpperCase() + sessionStatus.slice(1)}
            </Badge>
            <h2 className="font-semibold text-sm text-slate-900 truncate max-w-xs">
              {currentSession.title}
            </h2>
            {currentSession.isEmergency && (
              <Badge className="bg-red-600 text-white text-[10px]">
                <AlertTriangle className="h-2.5 w-2.5 mr-0.5" /> EMERGENCY
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {sessionStatus !== 'ended' && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" className="text-xs h-8">
                    <CircleOff className="h-3.5 w-3.5 mr-1" />
                    End Session
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-white border-slate-200 text-slate-900">
                  <AlertDialogHeader>
                    <AlertDialogTitle>End Live Session?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will end the session for all participants. The session cannot be restarted.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleEndSession}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Yes, End Session
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}

            {sessionStatus === 'ended' && (
              <Button
                size="sm"
                className="text-xs h-8 bg-blue-600 hover:bg-blue-700 text-white"
                onClick={() => {
                  setSession(null)
                  setSessionStatus('idle')
                  setParticipants([])
                }}
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                New Session
              </Button>
            )}
          </div>
        </div>

        {/* Session body */}
        <div className="flex-1 flex min-h-0">
          {/* Main video area */}
          <div className="flex-1 min-w-0 p-4">
            {sessionStatus === 'ended' ? (
              <div className="h-full flex items-center justify-center">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="max-w-lg w-full"
                >
                  <Card className="border-slate-200 bg-white">
                    <CardHeader className="text-center pb-3">
                      <div className="h-14 w-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                        <CheckCircle2 className="h-8 w-8 text-green-600" />
                      </div>
                      <CardTitle className="text-lg">Session Ended</CardTitle>
                      <p className="text-sm text-slate-500 mt-1">
                        &quot;{currentSession.title}&quot; has ended successfully
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="bg-slate-50 rounded-lg p-3 space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Participants</span>
                          <span className="font-medium">{approvedParticipants.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Chat Messages</span>
                          <span className="font-medium">{useConsultationStore.getState().chatMessages.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Chat Enabled</span>
                          <span className="font-medium">{chatEnabled ? 'Yes' : 'No'}</span>
                        </div>
                      </div>
                      <Separator />
                      {approvedParticipants.length > 0 && (
                        <div>
                          <h3 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                            <FileText className="h-4 w-4 text-blue-500" />
                            Add Medical Reports
                          </h3>
                          <AdminMedicalReport
                            sessionId={currentSession.id}
                            participants={approvedParticipants}
                          />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              </div>
            ) : (
              <AdminVideoBroadcaster
                sessionId={currentSession.id}
                sessionStatus={sessionStatus}
                onGoLive={handleGoLive}
                onEndSession={handleEndSession}
              />
            )}
          </div>

          {/* Right sidebar: Queue / Chat / Report */}
          {sessionStatus !== 'ended' && (
            <div className="w-80 shrink-0 bg-white rounded-lg border border-slate-200 shadow-sm flex flex-col mr-4 my-4">
              <div className="flex border-b border-slate-200">
                {(['queue', 'chat', 'report'] as const).map((tab) => {
                  const icons = { queue: Users, chat: MessageSquare, report: FileText }
                  const Icon = icons[tab]
                  return (
                    <button
                      key={tab}
                      className={`flex-1 py-2.5 text-xs font-medium flex items-center justify-center gap-1 transition-colors ${
                        rightPanel === tab
                          ? 'text-blue-600 border-b-2 border-blue-500'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                      onClick={() => setRightPanel(tab)}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                  )
                })}
              </div>

              <div className="flex-1 min-h-0">
                {rightPanel === 'queue' && (
                  <AdminPatientQueue
                    sessionId={currentSession.id}
                    maxParticipants={currentSession.maxParticipants}
                    currentParticipantCount={approvedParticipants.length}
                  />
                )}
                {rightPanel === 'chat' && (
                  <AdminSessionChat
                    sessionId={currentSession.id}
                    sessionStatus={sessionStatus}
                  />
                )}
                {rightPanel === 'report' && (
                  <AdminMedicalReport
                    sessionId={currentSession.id}
                    participants={approvedParticipants}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ─── MAIN DASHBOARD VIEW ────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════

  return (
    <div className="space-y-6">
      {/* ── GO LIVE NOW Button ────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-xl bg-gradient-to-r from-red-600 to-red-700 p-6 shadow-lg"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-8 translate-x-8" />
        <div className="absolute bottom-0 left-1/2 w-24 h-24 bg-white/5 rounded-full translate-y-8" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-xl bg-white/10 flex items-center justify-center">
              <Radio className="h-7 w-7 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">GO LIVE NOW</h2>
              <p className="text-red-100 text-sm mt-0.5">Start an emergency live consultation session immediately</p>
            </div>
          </div>
          <Button
            size="lg"
            className="bg-white text-red-600 hover:bg-red-50 font-bold shadow-lg h-12 px-8"
            onClick={() => {
              setShowGoLiveDialog(true)
              fetchPatients()
            }}
          >
            <Radio className="h-5 w-5 mr-2" />
            GO LIVE
          </Button>
        </div>
      </motion.div>

      {/* ── Quick Stats ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-red-50 flex items-center justify-center">
                <Radio className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{activeLiveSessions.length}</p>
                <p className="text-xs text-slate-500">Active Live</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{upcomingSessions.length}</p>
                <p className="text-xs text-slate-500">Upcoming</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-green-50 flex items-center justify-center">
                <UserCheck className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {patients.filter((p) => p.isApproved).length}
                </p>
                <p className="text-xs text-slate-500">Approved Patients</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{patients.length}</p>
                <p className="text-xs text-slate-500">Total Patients</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Tab-based Content ─────────────────────────────────────────────── */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-100">
          <TabsTrigger
            value="dashboard"
            className="text-slate-600 data-[state=active]:bg-white data-[state=active]:text-slate-900"
          >
            <Video className="h-4 w-4 mr-1.5" />
            Sessions
          </TabsTrigger>
          <TabsTrigger
            value="schedule"
            className="text-slate-600 data-[state=active]:bg-white data-[state=active]:text-slate-900"
          >
            <Calendar className="h-4 w-4 mr-1.5" />
            Schedule
          </TabsTrigger>
          <TabsTrigger
            value="patients"
            className="text-slate-600 data-[state=active]:bg-white data-[state=active]:text-slate-900"
          >
            <Users className="h-4 w-4 mr-1.5" />
            Patients
          </TabsTrigger>
        </TabsList>

        {/* ── Sessions Tab (Active + Upcoming) ──────────────────────────── */}
        <TabsContent value="dashboard" className="space-y-6 mt-4">
          {/* Active Live Sessions */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                <Radio className="h-4 w-4 text-red-500" />
                Active Live Sessions
              </h3>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-slate-500"
                onClick={fetchSessions}
              >
                <Loader2 className={`h-3.5 w-3.5 mr-1 ${isLoadingSessions ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>

            {isLoadingSessions && activeLiveSessions.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            ) : activeLiveSessions.length === 0 ? (
              <Card className="border-slate-200 bg-white">
                <CardContent className="p-8 text-center">
                  <Radio className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm text-slate-500">No active live sessions</p>
                  <p className="text-xs text-slate-400 mt-1">Start an emergency session or begin a scheduled one</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {activeLiveSessions.map((session) => (
                  <motion.div
                    key={session.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="border-red-200 bg-white hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Badge className="bg-red-100 text-red-700 text-[10px]">
                              <Radio className="h-2.5 w-2.5 mr-0.5 animate-pulse" /> LIVE
                            </Badge>
                            {session.isEmergency && (
                              <Badge className="bg-amber-100 text-amber-700 text-[10px]">
                                <AlertTriangle className="h-2.5 w-2.5 mr-0.5" /> Emergency
                              </Badge>
                            )}
                          </div>
                          <Badge variant="outline" className="text-[10px] border-slate-200 text-slate-500">
                            {formatDuration(session.startedAt)}
                          </Badge>
                        </div>

                        <h4 className="font-semibold text-sm text-slate-900 mb-2 truncate">
                          {session.title}
                        </h4>

                        <div className="flex items-center gap-3 text-xs text-slate-500 mb-3">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {session.participantCount || 0} participants
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs h-8"
                            onClick={() => {
                              setSession(session)
                              setSessionStatus('live')
                            }}
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            Join
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="destructive"
                                size="sm"
                                className="text-xs h-8"
                              >
                                <StopCircle className="h-3.5 w-3.5 mr-1" />
                                End
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="bg-white border-slate-200 text-slate-900">
                              <AlertDialogHeader>
                                <AlertDialogTitle>End this session?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will disconnect all participants.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  className="bg-red-600 hover:bg-red-700"
                                  onClick={() => handleCancelSession(session.id)}
                                >
                                  End Session
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Sessions */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-amber-500" />
                Upcoming Scheduled Sessions
              </h3>
            </div>

            {upcomingSessions.length === 0 ? (
              <Card className="border-slate-200 bg-white">
                <CardContent className="p-8 text-center">
                  <Calendar className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm text-slate-500">No upcoming sessions</p>
                  <p className="text-xs text-slate-400 mt-1">Schedule a new session to get started</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {upcomingSessions.map((session) => (
                  <motion.div
                    key={session.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="border-slate-200 bg-white hover:shadow-md transition-shadow overflow-hidden">
                      {/* Thumbnail */}
                      <div className="h-28 bg-slate-100 relative">
                        {session.thumbnailUrl ? (
                          <img
                            src={session.thumbnailUrl}
                            alt={session.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-sky-50">
                            <Video className="h-8 w-8 text-blue-300" />
                          </div>
                        )}
                        <Badge className="absolute top-2 left-2 bg-amber-500 text-white text-[10px]">
                          <Clock className="h-2.5 w-2.5 mr-0.5" /> Upcoming
                        </Badge>
                      </div>

                      <CardContent className="p-3">
                        <h4 className="font-semibold text-sm text-slate-900 mb-1 truncate">
                          {session.title}
                        </h4>

                        {session.scheduledAt && (
                          <p className="text-xs text-slate-500 flex items-center gap-1 mb-2">
                            <Calendar className="h-3 w-3" />
                            {new Date(session.scheduledAt).toLocaleString()}
                          </p>
                        )}

                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {session.participantCount || 0} invited
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs h-8"
                            onClick={() => handleStartNow(session)}
                          >
                            <Play className="h-3.5 w-3.5 mr-1" />
                            Start Now
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs h-8 border-red-200 text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="bg-white border-slate-200 text-slate-900">
                              <AlertDialogHeader>
                                <AlertDialogTitle>Cancel this session?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will cancel &quot;{session.title}&quot; and notify all invited patients.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>No, Keep</AlertDialogCancel>
                                <AlertDialogAction
                                  className="bg-red-600 hover:bg-red-700"
                                  onClick={() => handleCancelSession(session.id)}
                                >
                                  Yes, Cancel
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Schedule Tab ──────────────────────────────────────────────── */}
        <TabsContent value="schedule" className="mt-4">
          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-600" />
                Schedule Live Session
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Title */}
              <div>
                <Label className="text-sm font-medium mb-1.5 block">Session Title *</Label>
                <Input
                  placeholder="e.g., Morning Consultation Hours"
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                  value={scheduleForm.title}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, title: e.target.value }))}
                />
              </div>

              {/* Description */}
              <div>
                <Label className="text-sm font-medium mb-1.5 block">Description (optional)</Label>
                <Textarea
                  placeholder="Brief description of this session..."
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 min-h-[60px]"
                  value={scheduleForm.description}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium mb-1.5 block">Date *</Label>
                  <Input
                    type="date"
                    className="bg-white border-slate-200 text-slate-900"
                    value={scheduleForm.date}
                    onChange={(e) => setScheduleForm((p) => ({ ...p, date: e.target.value }))}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium mb-1.5 block">Time *</Label>
                  <Input
                    type="time"
                    className="bg-white border-slate-200 text-slate-900"
                    value={scheduleForm.time}
                    onChange={(e) => setScheduleForm((p) => ({ ...p, time: e.target.value }))}
                  />
                </div>
              </div>

              {/* Thumbnail Upload */}
              <div>
                <Label className="text-sm font-medium mb-1.5 block">Thumbnail Image (optional)</Label>
                <div className="flex items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleThumbnailUpload}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs bg-white border-slate-200 text-slate-700"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 mr-1" />
                    )}
                    {isUploading ? 'Uploading...' : 'Upload Image'}
                  </Button>
                  {scheduleForm.thumbnailUrl && (
                    <div className="flex items-center gap-2">
                      <img
                        src={scheduleForm.thumbnailUrl}
                        alt="Thumbnail preview"
                        className="h-10 w-16 rounded object-cover border border-slate-200"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-slate-400 hover:text-red-500"
                        onClick={() => setScheduleForm((p) => ({ ...p, thumbnailUrl: '' }))}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Select Patients */}
              <div>
                <Label className="text-sm font-medium mb-1.5 block">
                  Select Patients (max 10) — {schedulePatientIds.length} selected
                </Label>
                <Input
                  placeholder="Search patients by name, email, or phone..."
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 mb-2"
                  value={schedulePatientSearch}
                  onChange={(e) => setSchedulePatientSearch(e.target.value)}
                />
                <ScrollArea className="max-h-48 border border-slate-200 rounded-lg">
                  <div className="p-2 space-y-1">
                    {filteredSchedulePatients.length === 0 ? (
                      <p className="text-xs text-slate-400 py-3 text-center">No approved patients found</p>
                    ) : (
                      filteredSchedulePatients.map((patient) => (
                        <label
                          key={patient.id}
                          className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <Checkbox
                            checked={schedulePatientIds.includes(patient.id)}
                            onCheckedChange={(checked) => {
                              if (checked && schedulePatientIds.length < 10) {
                                setSchedulePatientIds((prev) => [...prev, patient.id])
                              } else {
                                setSchedulePatientIds((prev) => prev.filter((id) => id !== patient.id))
                              }
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{patient.name}</p>
                            <p className="text-xs text-slate-500 truncate">{patient.email}</p>
                          </div>
                        </label>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>

              {/* Notes */}
              <div>
                <Label className="text-sm font-medium mb-1.5 block">Notes (optional)</Label>
                <Textarea
                  placeholder="Any additional notes..."
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 min-h-[50px]"
                  value={scheduleForm.notes}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>

              {/* Submit */}
              <Button
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                onClick={handleScheduleSession}
                disabled={isScheduling || !scheduleForm.title.trim() || !scheduleForm.date || !scheduleForm.time}
              >
                {isScheduling ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Scheduling...
                  </>
                ) : (
                  <>
                    <Calendar className="h-4 w-4 mr-2" /> Schedule Session
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Patients Tab ──────────────────────────────────────────────── */}
        <TabsContent value="patients" className="mt-4">
          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  Approved Patients
                </CardTitle>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      placeholder="Search patients..."
                      className="pl-8 w-56 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 text-xs h-8"
                      value={patientFilterSearch}
                      onChange={(e) => {
                        setPatientFilterSearch(e.target.value)
                        if (e.target.value.length > 2) fetchPatients(e.target.value)
                      }}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    onClick={() => fetchPatients(patientFilterSearch)}
                  >
                    <Loader2 className={`h-3.5 w-3.5 ${isLoadingPatients ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingPatients && patients.length === 0 ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              ) : filteredManagePatients.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm text-slate-500">No patients found</p>
                  <p className="text-xs text-slate-400 mt-1">Patients will appear here once they register for consultations</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left text-xs font-medium text-slate-500 pb-3 pr-4">Patient</th>
                        <th className="text-left text-xs font-medium text-slate-500 pb-3 pr-4 hidden sm:table-cell">Contact</th>
                        <th className="text-left text-xs font-medium text-slate-500 pb-3 pr-4 hidden md:table-cell">Approved</th>
                        <th className="text-left text-xs font-medium text-slate-500 pb-3 pr-4">Status</th>
                        <th className="text-right text-xs font-medium text-slate-500 pb-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredManagePatients.map((patient) => (
                        <tr key={patient.id} className="hover:bg-slate-50">
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2.5">
                              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-semibold shrink-0">
                                {patient.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900 truncate">{patient.name}</p>
                                {patient.age && patient.gender && (
                                  <p className="text-xs text-slate-400">{patient.age}y, {patient.gender}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-4 hidden sm:table-cell">
                            <div className="space-y-0.5">
                              <p className="text-xs text-slate-600 flex items-center gap-1">
                                <Mail className="h-3 w-3" /> {patient.email}
                              </p>
                              <p className="text-xs text-slate-500 flex items-center gap-1">
                                <Phone className="h-3 w-3" /> {patient.phone}
                              </p>
                            </div>
                          </td>
                          <td className="py-3 pr-4 hidden md:table-cell">
                            <p className="text-xs text-slate-500">
                              {patient.approvedAt
                                ? new Date(patient.approvedAt).toLocaleDateString()
                                : '—'}
                            </p>
                          </td>
                          <td className="py-3 pr-4">
                            {patient.isApproved ? (
                              <Badge className="bg-green-100 text-green-700 text-[10px]">
                                <UserCheck className="h-2.5 w-2.5 mr-0.5" /> Approved
                              </Badge>
                            ) : (
                              <Badge className="bg-slate-100 text-slate-600 text-[10px]">
                                <Clock className="h-2.5 w-2.5 mr-0.5" /> Pending
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            {patient.isApproved ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs h-7 border-red-200 text-red-600 hover:bg-red-50"
                                onClick={() => handleToggleApproval(patient.id, false)}
                              >
                                <UserX className="h-3 w-3 mr-1" /> Revoke
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                className="text-xs h-7 bg-green-600 hover:bg-green-700 text-white"
                                onClick={() => handleToggleApproval(patient.id, true)}
                              >
                                <UserCheck className="h-3 w-3 mr-1" /> Approve
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* ── GO LIVE NOW Dialog ──────────────────────────────────────────────── */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <Dialog open={showGoLiveDialog} onOpenChange={setShowGoLiveDialog}>
        <DialogContent className="bg-white border-slate-200 text-slate-900 max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Radio className="h-5 w-5 text-red-600" />
              GO LIVE NOW - Emergency Session
            </DialogTitle>
            <DialogDescription>
              Select approved patients to invite to this emergency live consultation. The session will start immediately.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder="Search patients by name, email, or phone..."
                className="pl-8 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
              />
            </div>

            {/* Selected count */}
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">
                {selectedPatientIds.length} of 10 patients selected
              </span>
              {selectedPatientIds.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs h-6 text-slate-400"
                  onClick={() => setSelectedPatientIds([])}
                >
                  Clear all
                </Button>
              )}
            </div>

            {/* Patient list */}
            <ScrollArea className="max-h-64 border border-slate-200 rounded-lg">
              <div className="p-2 space-y-1">
                {filteredApprovedPatients.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    {patients.filter((p) => p.isApproved).length === 0
                      ? 'No approved patients yet. Approve patients from the Patients tab first.'
                      : 'No patients match your search.'}
                  </p>
                ) : (
                  filteredApprovedPatients.map((patient) => (
                    <label
                      key={patient.id}
                      className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-colors ${
                        selectedPatientIds.includes(patient.id)
                          ? 'bg-red-50 border border-red-200'
                          : 'hover:bg-slate-50 border border-transparent'
                      }`}
                    >
                      <Checkbox
                        checked={selectedPatientIds.includes(patient.id)}
                        onCheckedChange={(checked) => {
                          if (checked && selectedPatientIds.length < 10) {
                            setSelectedPatientIds((prev) => [...prev, patient.id])
                          } else {
                            setSelectedPatientIds((prev) => prev.filter((id) => id !== patient.id))
                          }
                        }}
                      />
                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-semibold shrink-0">
                        {patient.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{patient.name}</p>
                        <p className="text-xs text-slate-500 truncate">{patient.email} · {patient.phone}</p>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowGoLiveDialog(false)
                setSelectedPatientIds([])
                setPatientSearch('')
              }}
            >
              Cancel
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleGoLiveNow}
              disabled={isCreatingSession || selectedPatientIds.length === 0}
            >
              {isCreatingSession ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Starting...
                </>
              ) : (
                <>
                  <Radio className="h-4 w-4 mr-2" /> Start Live Session
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
