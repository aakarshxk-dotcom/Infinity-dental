'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Video,
  Loader2,
  RefreshCw,
  AlertCircle,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  ImageIcon,
} from 'lucide-react'
import { useConsultationStore, type LiveSession } from '@/lib/consultation-store'
import { consultationFetch } from '@/lib/consultation-api'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

interface ConsultationRequest {
  id: string
  userId: string
  sessionId?: string | null
  name: string
  age?: number | null
  phone: string
  dentalIssue: string
  imageUrls?: string | null
  status: 'pending' | 'approved' | 'rejected' | 'completed'
  notes?: string | null
  reviewedAt?: string | null
  createdAt: string
  session?: {
    id: string
    title: string
    roomId: string
    status: string
  } | null
}

interface PatientStatusProps {
  onJoinLive?: (sessionId: string) => void
}

const statusConfig = {
  pending: {
    label: 'Awaiting Approval',
    icon: Clock,
    variant: 'outline' as const,
    className: 'border-yellow-500/50 text-yellow-600 dark:text-yellow-400 bg-yellow-500/10',
    dotColor: 'bg-yellow-500',
  },
  approved: {
    label: 'Approved',
    icon: CheckCircle2,
    variant: 'default' as const,
    className: 'border-green-500/50 text-green-600 dark:text-green-400 bg-green-500/10',
    dotColor: 'bg-green-500',
  },
  rejected: {
    label: 'Not Approved',
    icon: XCircle,
    variant: 'destructive' as const,
    className: 'border-red-500/50 text-red-600 dark:text-red-400 bg-red-500/10',
    dotColor: 'bg-red-500',
  },
  completed: {
    label: 'Completed',
    icon: FileText,
    variant: 'secondary' as const,
    className: 'border-blue-500/50 text-blue-600 dark:text-blue-400 bg-blue-500/10',
    dotColor: 'bg-blue-500',
  },
}

export function PatientStatus({ onJoinLive }: PatientStatusProps) {
  const { consultationUser } = useConsultationStore()
  const [requests, setRequests] = useState<ConsultationRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Upcoming sessions state
  const [upcomingSessions, setUpcomingSessions] = useState<LiveSession[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [sessionsError, setSessionsError] = useState<string | null>(null)

  // Approval status - derived from consultationUser
  // The ConsultationUser type from the store doesn't include isApproved,
  // so we'll fetch it from the API
  const [approvalStatus, setApprovalStatus] = useState<{ isApproved: boolean; approvedAt: string | null } | null>(null)

  const fetchRequests = useCallback(async () => {
    if (!consultationUser?.id) return

    try {
      const res = await consultationFetch(`/api/consultation/request?userId=${consultationUser.id}`)
      const data = await res.json()

      if (data.success) {
        setRequests(data.data)
      } else {
        setError(data.error || 'Failed to fetch requests')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [consultationUser?.id])

  const fetchUpcomingSessions = useCallback(async () => {
    if (!consultationUser?.id) return

    setSessionsLoading(true)
    try {
      const res = await consultationFetch('/api/consultation/my-sessions')
      const data = await res.json()

      if (data.success) {
        // Filter sessions where status is 'waiting' or 'live'
        const active = data.data.filter(
          (s: LiveSession) => s.status === 'waiting' || s.status === 'live'
        )
        setUpcomingSessions(active)
      } else {
        setSessionsError(data.error || 'Failed to fetch sessions')
      }
    } catch {
      setSessionsError('Network error. Please try again.')
    } finally {
      setSessionsLoading(false)
    }
  }, [consultationUser?.id])

  const fetchApprovalStatus = useCallback(async () => {
    if (!consultationUser?.id) return

    try {
      const res = await consultationFetch('/api/consultation/patients?approved=false')
      const data = await res.json()

      if (data.success) {
        const currentUser = data.data.find(
          (u: { id: string; isApproved: boolean; approvedAt: string | null }) => u.id === consultationUser.id
        )
        if (currentUser) {
          setApprovalStatus({
            isApproved: currentUser.isApproved,
            approvedAt: currentUser.approvedAt,
          })
        }
      }
    } catch {
      // Silently fail - approval status is secondary info
    }
  }, [consultationUser?.id])

  // Initial fetch
  useEffect(() => {
    fetchRequests()
    fetchUpcomingSessions()
    fetchApprovalStatus()
  }, [fetchRequests, fetchUpcomingSessions, fetchApprovalStatus])

  // Auto-refresh every 10 seconds if there are pending requests
  useEffect(() => {
    const hasPending = requests.some((r) => r.status === 'pending')
    if (!hasPending) return

    const interval = setInterval(fetchRequests, 10000)
    return () => clearInterval(interval)
  }, [requests, fetchRequests])

  // Auto-refresh upcoming sessions every 15 seconds
  useEffect(() => {
    const interval = setInterval(fetchUpcomingSessions, 15000)
    return () => clearInterval(interval)
  }, [fetchUpcomingSessions])

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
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

  const parseImageUrls = (imageUrls: string | null | undefined): string[] => {
    if (!imageUrls) return []
    try {
      const parsed = JSON.parse(imageUrls)
      return Array.isArray(parsed) ? parsed : [parsed]
    } catch {
      return [imageUrls]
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

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="size-5 text-primary" />
              My Consultation Requests
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="space-y-6"
    >
      {/* ── Approval Status Banner ────────────────────────────────────────── */}
      {approvalStatus && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {approvalStatus.isApproved ? (
            <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="size-5 text-green-500 shrink-0" />
                <div>
                  <p className="font-medium text-sm text-green-700 dark:text-green-400">
                    Account Approved
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    You are approved to join live consultation sessions.
                    {approvalStatus.approvedAt && (
                      <span> Approved on {formatDate(approvalStatus.approvedAt)}</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-4">
              <div className="flex items-center gap-3">
                <ShieldAlert className="size-5 text-yellow-500 shrink-0" />
                <div>
                  <p className="font-medium text-sm text-yellow-700 dark:text-yellow-400">
                    Awaiting Admin Approval
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    You need admin approval before you can join live sessions.
                    Our dental team will review your registration shortly.
                  </p>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* ── Upcoming Live Sessions ─────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Video className="size-5 text-primary" />
                Upcoming Live Sessions
              </CardTitle>
              <CardDescription className="mt-1">
                Sessions you&apos;re invited to join
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={fetchUpcomingSessions}
              className="gap-1.5"
            >
              <RefreshCw className="size-3.5" />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {sessionsError && (
            <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              {sessionsError}
              <Button variant="ghost" size="sm" onClick={fetchUpcomingSessions} className="ml-auto">
                Retry
              </Button>
            </div>
          )}

          {sessionsLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="size-20 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-8 w-20" />
                  </div>
                </div>
              ))}
            </div>
          ) : upcomingSessions.length === 0 ? (
            <div className="text-center py-8">
              <Video className="size-12 mx-auto text-muted-foreground/30 mb-3" />
              <h4 className="text-sm font-medium text-muted-foreground">No upcoming sessions</h4>
              <p className="text-xs text-muted-foreground/70 mt-1">
                You&apos;ll see your scheduled live sessions here
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              <AnimatePresence>
                {upcomingSessions.map((session, index) => (
                  <motion.div
                    key={session.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: index * 0.05 }}
                    className="rounded-lg border border-border p-4 hover:border-primary/20 transition-colors"
                  >
                    <div className="flex gap-3">
                      {/* Thumbnail */}
                      <div className="size-20 rounded-lg overflow-hidden shrink-0 bg-muted">
                        {session.thumbnailUrl ? (
                          <img
                            src={session.thumbnailUrl}
                            alt={session.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                            <ImageIcon className="size-6 text-primary/40" />
                          </div>
                        )}
                      </div>

                      {/* Session info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {getSessionStatusBadge(session.status)}
                          {session.isEmergency && (
                            <Badge className="bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-400 gap-1">
                              Emergency
                            </Badge>
                          )}
                        </div>

                        <p className="text-sm font-medium truncate">
                          {session.title}
                        </p>

                        {session.scheduledAt && (
                          <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                            <Calendar className="size-3" />
                            {formatSessionDate(session.scheduledAt)}
                          </div>
                        )}

                        {session.participantCount !== undefined && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {session.participantCount} participant{session.participantCount !== 1 ? 's' : ''}
                          </p>
                        )}

                        {/* Join button */}
                        {session.status === 'live' && (
                          <Button
                            size="sm"
                            onClick={() => onJoinLive?.(session.id)}
                            className="mt-2 gap-1.5"
                          >
                            <Video className="size-3.5" />
                            Join Session
                          </Button>
                        )}
                        {session.status === 'waiting' && (
                          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="size-3" />
                            Session not yet live
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Consultation Requests ─────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="size-5 text-primary" />
                My Consultation Requests
              </CardTitle>
              <CardDescription className="mt-1">
                Track the status of your consultation requests
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={fetchRequests}
              className="gap-1.5"
            >
              <RefreshCw className="size-3.5" />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              {error}
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchRequests}
                className="ml-auto"
              >
                Retry
              </Button>
            </div>
          )}

          {requests.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="size-12 mx-auto text-muted-foreground/30 mb-3" />
              <h4 className="text-sm font-medium text-muted-foreground">No consultation requests yet</h4>
              <p className="text-xs text-muted-foreground/70 mt-1">
                Submit a consultation request to get started
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              <AnimatePresence>
                {requests.map((request, index) => {
                  const config = statusConfig[request.status]
                  const StatusIcon = config.icon

                  return (
                    <motion.div
                      key={request.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                      className="rounded-lg border border-border p-4 hover:border-primary/20 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={`${config.className} gap-1`}>
                              <StatusIcon className="size-3" />
                              {config.label}
                            </Badge>
                            {request.status === 'pending' && (
                              <Loader2 className="size-3.5 animate-spin text-yellow-500" />
                            )}
                          </div>

                          <p className="text-sm font-medium truncate">
                            {request.dentalIssue}
                          </p>

                          <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                            <span>{request.name}</span>
                            {request.age && <span>Age: {request.age}</span>}
                            <span>{formatDate(request.createdAt)}</span>
                          </div>

                          {/* Rejection reason */}
                          {request.status === 'rejected' && request.notes && (
                            <div className="mt-2 p-2 rounded bg-red-500/5 border border-red-500/10 text-xs text-red-600 dark:text-red-400">
                              Reason: {request.notes}
                            </div>
                          )}

                          {/* Completed - view report link */}
                          {request.status === 'completed' && (
                            <Button
                              variant="link"
                              size="sm"
                              className="mt-2 h-auto p-0 text-blue-500 gap-1"
                            >
                              <FileText className="size-3" />
                              View Report
                            </Button>
                          )}
                        </div>

                        {/* Join Live button for approved requests */}
                        {request.status === 'approved' && request.sessionId && (
                          <Button
                            size="sm"
                            onClick={() => onJoinLive?.(request.sessionId!)}
                            className="gap-1.5 shrink-0"
                          >
                            <Video className="size-3.5" />
                            JOIN LIVE
                          </Button>
                        )}

                        {/* Image thumbnails */}
                        {request.imageUrls && parseImageUrls(request.imageUrls).length > 0 && (
                          <div className="flex gap-1 shrink-0">
                            {parseImageUrls(request.imageUrls).slice(0, 2).map((img, imgIdx) => (
                              <div
                                key={imgIdx}
                                className="w-10 h-10 rounded border border-border overflow-hidden"
                              >
                                <img
                                  src={img.startsWith('data:') ? img : img}
                                  alt={`Attachment ${imgIdx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                            {parseImageUrls(request.imageUrls).length > 2 && (
                              <div className="w-10 h-10 rounded border border-border flex items-center justify-center text-xs text-muted-foreground bg-muted">
                                +{parseImageUrls(request.imageUrls).length - 2}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}
