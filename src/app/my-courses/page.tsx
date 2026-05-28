'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import Image from 'next/image'
import { BookOpen, Loader2, Clock, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react'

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
  course: Course
  status: string
  enrolledAt: string
}

export default function MyCoursesPage() {
  const router = useRouter()
  const { data: session, status: authStatus } = useSession()

  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      router.push('/api/auth/signin?callbackUrl=/my-courses')
      return
    }
    if (authStatus !== 'authenticated') return

    async function fetchEnrollments() {
      try {
        const res = await fetch('/api/enrollments')
        if (!res.ok) throw new Error('Failed to fetch enrollments')
        const data = await res.json()
        const list: Enrollment[] = Array.isArray(data) ? data : data.enrollments || []
        setEnrollments(list)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong')
      } finally {
        setLoading(false)
      }
    }
    fetchEnrollments()
  }, [authStatus, router])

  if (authStatus === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          <p className="text-slate-400 text-sm">Loading your courses...</p>
        </div>
      </div>
    )
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
            <CheckCircle2 className="w-3 h-3" />
            Approved
          </span>
        )
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3" />
            Payment Under Review
          </span>
        )
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
            <XCircle className="w-3 h-3" />
            Rejected
          </span>
        )
      default:
        return null
    }
  }

  const getCourseTitle = (enrollment: Enrollment): string => {
    return enrollment.course?.title || 'Unknown Course'
  }

  const getCourseThumbnail = (enrollment: Enrollment): string | undefined => {
    return enrollment.course?.thumbnailUrl || undefined
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="relative pt-28 pb-16 px-4 overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.06]" />
        <div className="absolute top-0 right-1/3 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-3xl" />
        <div className="relative z-10 max-w-7xl mx-auto">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 text-blue-200/70 hover:text-white transition-colors mb-6 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-blue-300" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white">My Courses</h1>
          </div>
          <p className="text-blue-200/70">Courses you have enrolled in or purchased access to.</p>
        </div>
      </section>

      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          {error && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-100 mb-4">
                <XCircle className="w-6 h-6 text-red-500" />
              </div>
              <p className="text-red-500 mb-4">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-2.5 rounded-xl bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {!error && enrollments.length === 0 && (
            <div className="text-center py-20">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 mb-4">
                <BookOpen className="w-8 h-8 text-slate-300" />
              </div>
              <h3 className="text-xl font-semibold text-slate-700 mb-2">No Enrolled Courses</h3>
              <p className="text-slate-400 mb-6 max-w-md mx-auto">
                You have not enrolled in any courses yet. Browse our catalog to find the right course for you.
              </p>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-500 text-white font-medium hover:bg-blue-600 transition-colors"
              >
                Browse Courses
              </Link>
            </div>
          )}

          {!error && enrollments.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {enrollments.map((enrollment) => (
                <div
                  key={enrollment.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300"
                >
                  <div className="relative h-40 bg-gradient-to-br from-blue-500 to-indigo-600">
                    {getCourseThumbnail(enrollment) && (
                      <Image
                        src={getCourseThumbnail(enrollment)!}
                        alt={getCourseTitle(enrollment)}
                        fill
                        className="object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    <div className="absolute top-3 right-3">
                      {getStatusBadge(enrollment.status)}
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-bold text-slate-800 mb-2 line-clamp-2">
                      {getCourseTitle(enrollment)}
                    </h3>
                    {enrollment.status === 'approved' && (
                      <Link
                        href={`/courses/${enrollment.course?.id || enrollment.courseId}`}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        Access Course
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                      </Link>
                    )}
                    {enrollment.status === 'pending' && (
                      <p className="text-sm text-amber-600 flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        Awaiting verification
                      </p>
                    )}
                    {enrollment.status === 'rejected' && (
                      <p className="text-sm text-red-500">
                        Contact support for assistance.
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
