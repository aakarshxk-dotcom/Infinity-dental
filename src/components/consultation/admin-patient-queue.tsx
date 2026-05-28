'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  UserPlus,
  UserCheck,
  UserX,
  Clock,
  Phone,
  Calendar,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  FileText,
  RefreshCw,
  Users,
  AlertCircle,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { useConsultationStore } from '@/lib/consultation-store'
import { consultationFetch } from '@/lib/consultation-api'
import { useSignaling } from '@/hooks/use-signaling'

interface ConsultationRequestItem {
  id: string
  userId: string
  name: string
  age?: number | null
  phone: string
  dentalIssue: string
  imageUrls?: string | null
  status: string
  notes?: string | null
  createdAt: string
  user?: {
    id: string
    name: string
    email: string
    phone: string
    avatar?: string
  }
  session?: {
    id: string
    title: string
    status: string
  }
}

interface AdminPatientQueueProps {
  sessionId: string
  maxParticipants: number
  currentParticipantCount: number
}

export default function AdminPatientQueue({
  sessionId,
  maxParticipants,
  currentParticipantCount,
}: AdminPatientQueueProps) {
  const [pendingRequests, setPendingRequests] = useState<ConsultationRequestItem[]>([])
  const [approvedRequests, setApprovedRequests] = useState<ConsultationRequestItem[]>([])
  const [rejectedRequests, setRejectedRequests] = useState<ConsultationRequestItem[]>([])
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [notesMap, setNotesMap] = useState<Record<string, string>>({})
  const [isProcessing, setIsProcessing] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeSection, setActiveSection] = useState<'pending' | 'approved' | 'rejected'>('pending')

  const { consultationUser, pendingQueue } = useConsultationStore()
  const { approveJoin, rejectJoin, connect } = useSignaling()

  // Fetch requests from API
  const fetchRequests = useCallback(async () => {
    try {
      const res = await consultationFetch('/api/consultation/request')
      if (!res.ok) throw new Error('Failed to fetch requests')
      const json = await res.json()
      if (json.success) {
        const all: ConsultationRequestItem[] = json.data
        setPendingRequests(all.filter((r) => r.status === 'pending'))
        setApprovedRequests(all.filter((r) => r.status === 'approved'))
        setRejectedRequests(all.filter((r) => r.status === 'rejected'))
      }
    } catch {
      setError('Failed to load requests')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  // Auto-refresh every 15 seconds as backup
  useEffect(() => {
    const interval = setInterval(fetchRequests, 15000)
    return () => clearInterval(interval)
  }, [fetchRequests])

  // Update pending when socket queue changes
  useEffect(() => {
    if (pendingQueue.length > 0) {
      fetchRequests()
    }
  }, [pendingQueue, fetchRequests])

  // Handle approve
  const handleApprove = useCallback(async (request: ConsultationRequestItem) => {
    setIsProcessing(request.id)
    try {
      const res = await consultationFetch('/api/consultation/approve', {
        method: 'POST',
        body: JSON.stringify({
          requestId: request.id,
          action: 'approve',
          sessionId,
          notes: notesMap[request.id] || undefined,
        }),
      })

      if (!res.ok) {
        const json = await res.json()
        throw new Error(json.error || 'Failed to approve')
      }

      // Also notify via signaling
      approveJoin({ userId: request.userId, sessionId })

      // Refresh list
      await fetchRequests()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve request')
    } finally {
      setIsProcessing(null)
    }
  }, [sessionId, notesMap, approveJoin, fetchRequests])

  // Handle reject
  const handleReject = useCallback(async (request: ConsultationRequestItem) => {
    setIsProcessing(request.id)
    try {
      const res = await consultationFetch('/api/consultation/approve', {
        method: 'POST',
        body: JSON.stringify({
          requestId: request.id,
          action: 'reject',
          sessionId,
          notes: notesMap[request.id] || undefined,
        }),
      })

      if (!res.ok) {
        const json = await res.json()
        throw new Error(json.error || 'Failed to reject')
      }

      // Also notify via signaling
      rejectJoin({ userId: request.userId, sessionId })

      // Refresh list
      await fetchRequests()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject request')
    } finally {
      setIsProcessing(null)
    }
  }, [sessionId, notesMap, rejectJoin, fetchRequests])

  const parseImageUrls = (imageUrls: string | null | undefined): string[] => {
    if (!imageUrls) return []
    try {
      const parsed = JSON.parse(imageUrls)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-blue-500" />
          <h3 className="font-semibold text-sm">Patient Queue</h3>
          <Badge variant="outline" className="text-xs">
            {currentParticipantCount}/{maxParticipants}
          </Badge>
        </div>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={fetchRequests}>
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* ── Section Tabs ──────────────────────────────────────────────────── */}
      <div className="flex border-b">
        {(['pending', 'approved', 'rejected'] as const).map((section) => {
          const count =
            section === 'pending'
              ? pendingRequests.length
              : section === 'approved'
                ? approvedRequests.length
                : rejectedRequests.length

          return (
            <button
              key={section}
              className={`flex-1 px-3 py-2 text-xs font-medium transition-colors relative ${
                activeSection === section
                  ? 'text-blue-600 border-b-2 border-blue-500'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
              onClick={() => setActiveSection(section)}
            >
              {section.charAt(0).toUpperCase() + section.slice(1)}
              {count > 0 && (
                <Badge
                  variant={section === 'pending' ? 'default' : 'secondary'}
                  className={`ml-1.5 h-4 px-1 text-[10px] ${
                    section === 'pending' ? 'bg-red-500' : ''
                  }`}
                >
                  {count}
                </Badge>
              )}
            </button>
          )
        })}
      </div>

      {/* ── Error State ───────────────────────────────────────────────────── */}
      {error && (
        <div className="mx-4 mt-3 p-2 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 text-red-700 text-xs">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5 ml-auto"
            onClick={() => setError(null)}
          >
            ×
          </Button>
        </div>
      )}

      {/* ── Request List ──────────────────────────────────────────────────── */}
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-2">
          {isLoading && pendingRequests.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400">
              <RefreshCw className="h-6 w-6 animate-spin mb-2" />
              <p className="text-xs">Loading requests...</p>
            </div>
          )}

          {!isLoading && activeSection === 'pending' && pendingRequests.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400">
              <Clock className="h-8 w-8 mb-2" />
              <p className="text-sm">No pending requests</p>
              <p className="text-xs">New requests will appear here in real-time</p>
            </div>
          )}

          <AnimatePresence mode="popLayout">
            {(activeSection === 'pending' ? pendingRequests : activeSection === 'approved' ? approvedRequests : rejectedRequests).map(
              (request) => {
                const isExpanded = expandedId === request.id
                const images = parseImageUrls(request.imageUrls)
                const isPending = request.status === 'pending'
                const isApproved = request.status === 'approved'
                const isRejected = request.status === 'rejected'

                return (
                  <motion.div
                    key={request.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: isApproved ? 50 : isRejected ? -50 : 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Card
                      className={`border transition-colors cursor-pointer ${
                        isPending
                          ? 'border-amber-200 bg-amber-50/50 hover:border-amber-300'
                          : isApproved
                            ? 'border-green-200 bg-green-50/50'
                            : 'border-red-200 bg-red-50/50'
                      }`}
                      onClick={() => setExpandedId(isExpanded ? null : request.id)}
                    >
                      <CardContent className="p-3">
                        {/* Compact view */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0 ${
                                isPending
                                  ? 'bg-amber-500'
                                  : isApproved
                                    ? 'bg-green-500'
                                    : 'bg-red-500'
                              }`}
                            >
                              {request.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">{request.name}</p>
                              <p className="text-xs text-slate-500 truncate">
                                {request.dentalIssue}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isPending && (
                              <Badge variant="outline" className="text-[10px] border-amber-300 text-amber-700">
                                Pending
                              </Badge>
                            )}
                            {isApproved && (
                              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">
                                <UserCheck className="h-2.5 w-2.5 mr-0.5" /> Approved
                              </Badge>
                            )}
                            {isRejected && (
                              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">
                                <UserX className="h-2.5 w-2.5 mr-0.5" /> Rejected
                              </Badge>
                            )}
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-400" />
                            )}
                          </div>
                        </div>

                        {/* Expanded details */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <div className="mt-3 space-y-3">
                                <Separator />

                                {/* Patient details */}
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                  {request.age && (
                                    <div className="flex items-center gap-1.5 text-slate-600">
                                      <Calendar className="h-3 w-3" />
                                      <span>Age: {request.age}</span>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-1.5 text-slate-600">
                                    <Phone className="h-3 w-3" />
                                    <span>{request.phone}</span>
                                  </div>
                                  <div className="col-span-2 flex items-start gap-1.5 text-slate-600">
                                    <FileText className="h-3 w-3 mt-0.5 shrink-0" />
                                    <span>{request.dentalIssue}</span>
                                  </div>
                                </div>

                                {/* Images */}
                                {images.length > 0 && (
                                  <div className="flex gap-2">
                                    {images.slice(0, 4).map((url, idx) => (
                                      <div
                                        key={idx}
                                        className="h-14 w-14 rounded-md bg-slate-200 overflow-hidden border border-slate-300 flex items-center justify-center"
                                      >
                                        <img
                                          src={url}
                                          alt={`Dental image ${idx + 1}`}
                                          className="h-full w-full object-cover"
                                          onError={(e) => {
                                            ;(e.target as HTMLImageElement).style.display = 'none'
                                          }}
                                        />
                                        <ImageIcon className="h-5 w-5 text-slate-400 absolute" />
                                      </div>
                                    ))}
                                    {images.length > 4 && (
                                      <div className="h-14 w-14 rounded-md bg-slate-100 flex items-center justify-center text-xs text-slate-500 border border-slate-200">
                                        +{images.length - 4}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Notes field for pending */}
                                {isPending && (
                                  <div>
                                    <label className="text-xs text-slate-500 mb-1 block">
                                      Notes (optional)
                                    </label>
                                    <Textarea
                                      placeholder="Add notes about this patient..."
                                      className="text-xs min-h-[60px]"
                                      value={notesMap[request.id] || ''}
                                      onChange={(e) =>
                                        setNotesMap((prev) => ({
                                          ...prev,
                                          [request.id]: e.target.value,
                                        }))
                                      }
                                      onClick={(e) => e.stopPropagation()}
                                    />
                                  </div>
                                )}

                                {/* Action buttons for pending */}
                                {isPending && (
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs h-8"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        handleApprove(request)
                                      }}
                                      disabled={isProcessing === request.id}
                                    >
                                      {isProcessing === request.id ? (
                                        <RefreshCw className="h-3 w-3 animate-spin mr-1" />
                                      ) : (
                                        <UserCheck className="h-3 w-3 mr-1" />
                                      )}
                                      Approve
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      className="flex-1 text-xs h-8"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        handleReject(request)
                                      }}
                                      disabled={isProcessing === request.id}
                                    >
                                      {isProcessing === request.id ? (
                                        <RefreshCw className="h-3 w-3 animate-spin mr-1" />
                                      ) : (
                                        <UserX className="h-3 w-3 mr-1" />
                                      )}
                                      Reject
                                    </Button>
                                  </div>
                                )}

                                {/* Show notes for processed requests */}
                                {!isPending && request.notes && (
                                  <div className="text-xs text-slate-500 bg-white/50 p-2 rounded">
                                    <span className="font-medium">Notes:</span> {request.notes}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              }
            )}
          </AnimatePresence>
        </div>
      </ScrollArea>
    </div>
  )
}
