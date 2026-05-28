'use client'

import { useState, useEffect, useRef, FormEvent } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { useSession, signIn } from 'next-auth/react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  ArrowLeft,
  Upload,
  X,
  CreditCard,
  Smartphone,
  Hash,
  User,
  ImageIcon,
} from 'lucide-react'

interface Course {
  id: string
  title: string
  description: string
  price: number
  thumbnailUrl?: string
}

interface Enrollment {
  id: string
  courseId: string
  status: string
  course: { id: string; title: string }
}

const UPI_APPS = [
  { name: 'Google Pay', file: 'gpay.svg' },
  { name: 'PhonePe', file: 'phonepe.svg' },
  { name: 'Paytm', file: 'paytm.svg' },
]

function QrFallback() {
  return (
    <div className="w-48 h-48 mx-auto mb-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center gap-2 p-4">
      <Smartphone className="w-8 h-8 text-slate-400" />
      <p className="text-xs text-slate-500 text-center leading-relaxed">
        Scan using any UPI app
      </p>
      <p className="text-[10px] text-slate-400 text-center">
        Pay to the UPI ID shown below
      </p>
    </div>
  )
}

function UpiAppIcons() {
  return (
    <div className="flex items-center justify-center gap-3 mt-3">
      {UPI_APPS.map((app) => (
        <div
          key={app.name}
          className="flex flex-col items-center gap-1.5 p-2 rounded-lg bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all"
        >
          <div className="w-10 h-7 flex items-center justify-center">
            <img
              src={`/images/icons/${app.file}`}
              alt={app.name}
              className="max-w-full max-h-full object-contain"
              onError={(e) => {
                const t = e.target as HTMLImageElement
                t.style.display = 'none'
              }}
            />
          </div>
          <span className="text-[10px] text-slate-500 font-medium whitespace-nowrap">{app.name}</span>
        </div>
      ))}
    </div>
  )
}

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: session, status } = useSession()

  const [course, setCourse] = useState<Course | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [showPayment, setShowPayment] = useState(false)
  const [paymentFile, setPaymentFile] = useState<File | null>(null)
  const [transactionId, setTransactionId] = useState('')
  const [upiId, setUpiId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [qrError, setQrError] = useState(false)

  const [existingEnrollment, setExistingEnrollment] = useState<Enrollment | null>(null)
  const [checkingEnrollment, setCheckingEnrollment] = useState(true)

  useEffect(() => {
    async function fetchCourse() {
      try {
        const res = await fetch(`/api/courses/${id}`, { cache: 'no-store' })
        if (!res.ok) {
          if (res.status === 404) setNotFound(true)
          return
        }
        const data = await res.json()
        setCourse(data.course || data)
      } catch {
        setNotFound(true)
      } finally {
        setLoading(false)
      }
    }
    fetchCourse()
  }, [id])

  useEffect(() => {
    if (status !== 'authenticated') {
      setCheckingEnrollment(false)
      return
    }
    async function check() {
      try {
        const res = await fetch('/api/enrollments')
        if (res.ok) {
          const data = await res.json()
          const enrollments: Enrollment[] = Array.isArray(data) ? data : data.enrollments || []
          const found = enrollments.find((e) => e.courseId === id || e.course?.id === id)
          if (found) setExistingEnrollment(found)
        }
      } catch {
      } finally {
        setCheckingEnrollment(false)
      }
    }
    check()
  }, [id, status])

  const handleBuy = () => {
    if (!session) {
      signIn('google', { callbackUrl: `/courses/${id}` })
      return
    }
    setShowPayment(true)
  }

  const validate = (): boolean => {
    const errors: Record<string, string> = {}
    if (!paymentFile && !transactionId.trim()) {
      errors.screenshot = 'Upload a screenshot or enter a transaction ID'
    }
    if (paymentFile && paymentFile.size > 5 * 1024 * 1024) {
      errors.screenshot = 'File must be under 5MB'
    }
    if (paymentFile && !['image/png', 'image/jpeg', 'image/webp'].includes(paymentFile.type)) {
      errors.screenshot = 'Only PNG, JPEG, or WebP allowed'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handlePaymentSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    setSubmitError('')

    try {
      let screenshotUrl = ''

      if (paymentFile) {
        const formData = new FormData()
        formData.append('file', paymentFile)
        formData.append('courseId', id)
        const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json()
          screenshotUrl = uploadData.url || uploadData.path || ''
        } else {
          const errData = await uploadRes.json().catch(() => null)
          throw new Error(errData?.error || 'Failed to upload screenshot')
        }
      }

      const purchaseRes = await fetch(`/api/courses/${id}/purchase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: (session as any).user?.id,
          screenshotUrl,
          transactionId: transactionId.trim() || undefined,
          upiId: upiId.trim() || undefined,
        }),
      })

      if (!purchaseRes.ok) {
        const errData = await purchaseRes.json().catch(() => null)
        throw new Error(errData?.message || errData?.error || 'Payment submission failed')
      }

      setSubmitSuccess(true)
      setTimeout(() => {
        setShowPayment(false)
        router.refresh()
      }, 3000)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          <p className="text-slate-400 text-sm">Loading course...</p>
        </div>
      </div>
    )
  }

  if (notFound || !course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center max-w-md mx-auto px-4">
          <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-700 mb-2">Course Not Found</h2>
          <p className="text-slate-400 mb-6">The course you are looking for does not exist or has been removed.</p>
          <button
            onClick={() => router.push('/courses')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-500 text-white font-medium hover:bg-blue-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse Courses
          </button>
        </div>
      </div>
    )
  }

  const statusLabel = existingEnrollment?.status === 'APPROVED' ? 'Access Granted'
    : existingEnrollment?.status === 'REJECTED' ? 'Payment Rejected'
    : 'Payment Under Review'

  const statusColor = existingEnrollment?.status === 'APPROVED' ? 'text-green-700 bg-green-50 border-green-200'
    : existingEnrollment?.status === 'REJECTED' ? 'text-red-700 bg-red-50 border-red-200'
    : 'text-amber-700 bg-amber-50 border-amber-200'

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <div className="relative h-64 md:h-80 bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.06]" />
        {course.thumbnailUrl && (
          <Image
            src={course.thumbnailUrl}
            alt={course.title}
            fill
            className="object-cover opacity-30"
            priority
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent" />
        <button
          onClick={() => router.push('/courses')}
          className="absolute top-6 left-6 z-10 flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 backdrop-blur-sm text-white/80 hover:text-white hover:bg-white/20 transition-all text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Courses
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-20 relative z-10">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 md:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 mb-8">
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white mb-4">
                {course.title}
              </h1>
              <div className="prose prose-slate dark:prose-invert max-w-none">
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                  {course.description}
                </p>
              </div>
            </div>

            <div className="lg:w-72 shrink-0">
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 p-6 sticky top-24">
                <div className="text-center mb-6">
                  <p className="text-sm text-slate-400 dark:text-slate-500 mb-1">Course Price</p>
                  <p className="text-3xl font-bold text-slate-900 dark:text-white">
                    ₹{course.price?.toLocaleString('en-IN') || 'Free'}
                  </p>
                </div>

                {existingEnrollment ? (
                  <div className="text-center">
                    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium mb-3 border ${statusColor}`}>
                      {existingEnrollment.status === 'APPROVED' ? <CheckCircle2 className="w-4 h-4" />
                        : existingEnrollment.status === 'REJECTED' ? <X className="w-4 h-4" />
                        : <Loader2 className="w-4 h-4 animate-spin" />}
                      {statusLabel}
                    </div>
                    {existingEnrollment.status === 'APPROVED' && (
                      <button className="w-full py-3 rounded-xl bg-blue-500 text-white font-semibold hover:bg-blue-600 transition-colors">
                        Access Course
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={handleBuy}
                    disabled={status === 'loading'}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold shadow-md hover:shadow-lg hover:from-blue-600 hover:to-blue-700 transition-all disabled:opacity-50"
                  >
                    {status === 'loading' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : !session ? (
                      <><Lock className="w-4 h-4" />Login to Purchase</>
                    ) : (
                      <><CreditCard className="w-4 h-4" />Buy Course</>
                    )}
                  </button>
                )}

                {!session && status !== 'loading' && (
                  <p className="text-xs text-slate-400 dark:text-slate-500 text-center mt-3">
                    Please login with Google to purchase this course.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showPayment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
            >
              {submitSuccess ? (
                <div className="p-8 text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200 }}
                    className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/50 mb-4"
                  >
                    <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
                  </motion.div>
                  <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Payment Submitted!</h3>
                  <p className="text-slate-500 dark:text-slate-400">Your payment has been submitted for verification. You will be notified once approved.</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800 dark:text-white">Complete Payment</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Course: <span className="font-medium text-slate-700 dark:text-slate-300">{course.title}</span>
                      </p>
                    </div>
                    <button
                      onClick={() => setShowPayment(false)}
                      className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* QR Section */}
                    <div className="text-center bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">
                        Scan & Pay — ₹{course.price?.toLocaleString('en-IN')}
                      </p>
                      {qrError ? (
                        <QrFallback />
                      ) : (
                        <div className="relative w-48 h-48 mx-auto mb-3">
                          <Image
                            src="/images/payment-qr.svg"
                            alt="Payment QR Code"
                            width={192}
                            height={192}
                            className="rounded-xl border border-slate-200 dark:border-slate-600 shadow-sm mx-auto"
                            onError={() => setQrError(true)}
                          />
                        </div>
                      )}
                      <p className="text-xs text-slate-400 dark:text-slate-500">
                        Scan using any UPI app
                      </p>
                      <UpiAppIcons />
                    </div>

                    <form onSubmit={handlePaymentSubmit} className="space-y-4">
                      {/* Screenshot Upload */}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Upload Payment Screenshot <span className="text-xs text-slate-400">(optional if TXN ID provided)</span>
                        </label>
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 dark:hover:border-blue-500 transition-all"
                        >
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              setPaymentFile(e.target.files?.[0] || null)
                              setFieldErrors((prev) => ({ ...prev, screenshot: '' }))
                            }}
                          />
                          {paymentFile ? (
                            <div className="flex flex-col items-center gap-2">
                              <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400">
                                <ImageIcon className="w-4 h-4" />
                                {paymentFile.name}
                              </div>
                              <p className="text-[10px] text-slate-400">
                                {(paymentFile.size / 1024 / 1024).toFixed(1)} MB
                              </p>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2 text-slate-400">
                              <Upload className="w-8 h-8" />
                              <p className="text-sm">Click to upload screenshot</p>
                              <p className="text-[10px]">PNG, JPEG or WebP — Max 5MB</p>
                            </div>
                          )}
                        </div>
                        {fieldErrors.screenshot && (
                          <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            {fieldErrors.screenshot}
                          </p>
                        )}
                      </div>

                      {/* Transaction ID */}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Transaction ID <span className="text-xs text-slate-400">(optional if screenshot provided)</span>
                        </label>
                        <div className="relative">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input
                            type="text"
                            value={transactionId}
                            onChange={(e) => setTransactionId(e.target.value)}
                            placeholder="Enter transaction ID or reference"
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 outline-none transition-all text-sm placeholder:text-slate-400"
                          />
                        </div>
                      </div>

                      {/* UPI ID */}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Your UPI ID <span className="text-xs text-slate-400">(optional)</span>
                        </label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="yourname@upi"
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 outline-none transition-all text-sm placeholder:text-slate-400"
                          />
                        </div>
                      </div>

                      {submitError && (
                        <motion.div
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-400"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          {submitError}
                        </motion.div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold shadow-md hover:shadow-lg hover:from-blue-600 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submitting ? (
                          <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>
                        ) : (
                          <><CreditCard className="w-4 h-4" /> Submit Payment</>
                        )}
                      </button>
                    </form>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}