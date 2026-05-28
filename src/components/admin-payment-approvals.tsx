'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  IndianRupee, Loader2, CheckCircle2, XCircle, Clock, Search, ImageIcon,
  ExternalLink, ChevronDown, ChevronRight, AlertTriangle, FileText, User, Mail, Calendar,
  Hash, Smartphone,
} from 'lucide-react'
import { toast } from 'sonner'

type PaymentStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

interface PaymentProof {
  id: string
  userId: string
  screenshotUrl: string
  transactionId?: string | null
  upiId?: string | null
  notes?: string | null
  status: PaymentStatus
  adminId?: string | null
  adminNote?: string | null
  createdAt: string
  updatedAt: string
  user?: { id: string; name: string | null; email: string }
  course?: { id: string; title: string; slug: string; price: number }
}

interface PaymentStats {
  total: number
  pending: number
  approved: number
  rejected: number
}

const statusTabs = [
  { value: '', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
]

function StatusBadge({ status }: { status: PaymentStatus }) {
  const config: Record<PaymentStatus, { className: string; label: string; icon: React.ReactNode }> = {
    PENDING: {
      className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
      label: 'Pending',
      icon: <Clock className="h-3 w-3 mr-1" />,
    },
    APPROVED: {
      className: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800',
      label: 'Approved',
      icon: <CheckCircle2 className="h-3 w-3 mr-1" />,
    },
    REJECTED: {
      className: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800',
      label: 'Rejected',
      icon: <XCircle className="h-3 w-3 mr-1" />,
    },
  }
  const { className, label, icon } = config[status]
  return (
    <Badge variant="outline" className={`text-xs font-medium ${className}`}>
      {icon}{label}
    </Badge>
  )
}

function formatCurrency(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN')
}

function formatDate(dateStr: string): string {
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

export default function AdminPaymentApprovals() {
  const [proofs, setProofs] = useState<PaymentProof[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const [showReviewDialog, setShowReviewDialog] = useState(false)
  const [reviewTarget, setReviewTarget] = useState<PaymentProof | null>(null)
  const [reviewAction, setReviewAction] = useState<'APPROVED' | 'REJECTED'>('APPROVED')
  const [adminNote, setAdminNote] = useState('')
  const [reviewing, setReviewing] = useState(false)

  const fetchProofs = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (statusFilter) params.set('status', statusFilter)
      if (searchQuery) params.set('search', searchQuery)
      params.set('limit', '50')
      const res = await fetch(`/api/admin/payment-proofs?${params}`)
      if (res.ok) {
        const result = await res.json()
        setProofs(result.paymentProofs || result.data || [])
      }
    } catch {
      toast.error('Failed to fetch payment proofs')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, searchQuery])

  useEffect(() => {
    fetchProofs()
  }, [fetchProofs])

  const stats: PaymentStats = {
    total: proofs.length,
    pending: proofs.filter((p) => p.status === 'PENDING').length,
    approved: proofs.filter((p) => p.status === 'APPROVED').length,
    rejected: proofs.filter((p) => p.status === 'REJECTED').length,
  }

  const openReview = (proof: PaymentProof, action: 'APPROVED' | 'REJECTED') => {
    setReviewTarget(proof)
    setReviewAction(action)
    setAdminNote('')
    setShowReviewDialog(true)
  }

  const handleReview = async () => {
    if (!reviewTarget) return
    setReviewing(true)
    try {
      const endpoint =
        reviewAction === 'APPROVED'
          ? `/api/admin/payment-proofs/${reviewTarget.id}/approve`
          : `/api/admin/payment-proofs/${reviewTarget.id}/reject`
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminNote: adminNote || undefined }),
      })
      if (res.ok) {
        toast.success(`Payment ${reviewAction === 'APPROVED' ? 'approved' : 'rejected'} successfully`)
        setShowReviewDialog(false)
        setReviewTarget(null)
        fetchProofs()
      } else {
        const data = await res.json()
        toast.error(data.error || `Failed to ${reviewAction === 'APPROVED' ? 'approve' : 'reject'} payment`)
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setReviewing(false)
    }
  }

  const filteredProofs = proofs.filter((p) => {
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    const name = p.user?.name?.toLowerCase() || ''
    const email = p.user?.email?.toLowerCase() || ''
    const courseTitle = p.course?.title?.toLowerCase() || ''
    const txnId = p.transactionId?.toLowerCase() || ''
    return name.includes(q) || email.includes(q) || courseTitle.includes(q) || txnId.includes(q)
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Payment Approvals</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Review and manage course payment proofs</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Total</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/10">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-700 dark:text-amber-400">{stats.pending}</p>
            <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">Pending</p>
          </CardContent>
        </Card>
        <Card className="border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-900/10">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-700 dark:text-green-400">{stats.approved}</p>
            <p className="text-xs text-green-600 dark:text-green-500 mt-1">Approved</p>
          </CardContent>
        </Card>
        <Card className="border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-900/10">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-700 dark:text-red-400">{stats.rejected}</p>
            <p className="text-xs text-red-600 dark:text-red-500 mt-1">Rejected</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by name, email, course, or TXN ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {statusTabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              statusFilter === tab.value
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
            {tab.value === 'PENDING' && stats.pending > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-200 text-amber-800 text-[10px] font-bold">
                {stats.pending}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto" />
            <p className="text-slate-500 dark:text-slate-400 mt-3 text-sm">Loading payment proofs...</p>
          </div>
        </div>
      ) : filteredProofs.length === 0 ? (
        <Card className="border-slate-200 dark:border-slate-700">
          <CardContent className="py-16 flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
              <IndianRupee className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300">No payment proofs found</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              {statusFilter
                ? `No ${statusFilter.toLowerCase()} payments to show`
                : 'Payment proofs will appear here when users submit them'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-lg text-slate-900 dark:text-white">Payment Proofs</CardTitle>
              <Badge variant="secondary" className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {filteredProofs.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-200 dark:border-slate-700 hover:bg-transparent">
                    <TableHead className="w-8"></TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400 font-semibold">User</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400 font-semibold hidden md:table-cell">Course</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400 font-semibold hidden lg:table-cell">TXN / UPI</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400 font-semibold hidden md:table-cell">Screenshot</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400 font-semibold">Status</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400 font-semibold hidden sm:table-cell">Date</TableHead>
                    <TableHead className="text-slate-600 dark:text-slate-400 font-semibold text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProofs.map((proof) => (
                    <TableRow
                      key={proof.id}
                      className="border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                      onClick={() => setExpandedId(expandedId === proof.id ? null : proof.id)}
                    >
                      <TableCell className="w-8">
                        {expandedId === proof.id ? (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-slate-400" />
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate max-w-[160px] text-slate-900 dark:text-white">
                            {proof.user?.name || 'Unknown'}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-[160px]">
                            {proof.user?.email || ''}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="text-sm text-slate-600 dark:text-slate-400 truncate max-w-[150px] block">
                          {proof.course?.title || '—'}
                        </span>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="space-y-0.5">
                          {proof.transactionId ? (
                            <span className="text-xs text-slate-600 dark:text-slate-400 block truncate max-w-[120px]">
                              <Hash className="h-3 w-3 inline mr-0.5" />
                              {proof.transactionId}
                            </span>
                          ) : null}
                          {proof.upiId ? (
                            <span className="text-xs text-slate-500 dark:text-slate-500 block truncate max-w-[120px]">
                              <Smartphone className="h-3 w-3 inline mr-0.5" />
                              {proof.upiId}
                            </span>
                          ) : null}
                          {!proof.transactionId && !proof.upiId ? (
                            <span className="text-xs text-slate-400">—</span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {proof.screenshotUrl ? (
                          <div
                            className="w-10 h-10 rounded-md bg-slate-100 dark:bg-slate-800 overflow-hidden cursor-pointer border border-slate-200 dark:border-slate-700"
                            onClick={(e) => {
                              e.stopPropagation()
                              window.open(proof.screenshotUrl, '_blank')
                            }}
                          >
                            <img
                              src={proof.screenshotUrl}
                              alt="Payment screenshot"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none'
                              }}
                            />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                            <ImageIcon className="h-4 w-4 text-slate-400" />
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={proof.status} />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <span className="text-sm text-slate-500 dark:text-slate-400">{formatDate(proof.createdAt)}</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {proof.status === 'PENDING' && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  openReview(proof, 'APPROVED')
                                }}
                                title="Approve"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                <span className="hidden sm:inline text-xs ml-1">Approve</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  openReview(proof, 'REJECTED')
                                }}
                                title="Reject"
                              >
                                <XCircle className="h-4 w-4" />
                                <span className="hidden sm:inline text-xs ml-1">Reject</span>
                              </Button>
                            </>
                          )}
                          {proof.status !== 'PENDING' && (
                            <span className="text-xs text-slate-400 italic">
                              {proof.adminNote ? 'With note' : '—'}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
        <DialogContent className="max-w-md bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white">
          <DialogHeader>
            <DialogTitle>
              {reviewAction === 'APPROVED' ? 'Approve Payment' : 'Reject Payment'}
            </DialogTitle>
            <DialogDescription>
              {reviewAction === 'APPROVED'
                ? 'Confirm that the payment proof is valid and approve the enrollment.'
                : 'Reject the payment proof and optionally provide a reason.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {reviewTarget && (
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500 dark:text-slate-400">User</span>
                  <span className="text-sm font-medium text-slate-800 dark:text-white">{reviewTarget.user?.name || 'Unknown'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500 dark:text-slate-400">Course</span>
                  <span className="text-sm font-medium text-slate-800 dark:text-white">{reviewTarget.course?.title || '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500 dark:text-slate-400">Amount</span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-white">
                    {reviewTarget.course?.price ? formatCurrency(reviewTarget.course.price) : '—'}
                  </span>
                </div>
                {reviewTarget.transactionId && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500 dark:text-slate-400">TXN ID</span>
                    <span className="text-sm font-medium text-slate-800 dark:text-white">{reviewTarget.transactionId}</span>
                  </div>
                )}
                {reviewTarget.upiId && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500 dark:text-slate-400">UPI ID</span>
                    <span className="text-sm font-medium text-slate-800 dark:text-white">{reviewTarget.upiId}</span>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="admin-note" className="text-slate-700 dark:text-slate-300">
                Admin Note <span className="text-xs text-slate-400 font-normal">(optional)</span>
              </Label>
              <Textarea
                id="admin-note"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder={
                  reviewAction === 'APPROVED'
                    ? 'Approved after verification...'
                    : 'Reason for rejection...'
                }
                rows={3}
                className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 placeholder:text-slate-400 resize-none"
              />
            </div>

            {reviewAction === 'REJECTED' && (
              <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-3 text-sm text-amber-800 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>Rejection is irreversible. The user will be notified and may submit a new proof.</span>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowReviewDialog(false)}
              className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleReview}
              disabled={reviewing}
              className={
                reviewAction === 'APPROVED'
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }
            >
              {reviewing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {reviewAction === 'APPROVED' ? 'Approve Payment' : 'Reject Payment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}