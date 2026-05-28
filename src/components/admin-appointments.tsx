'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import {
  CalendarDays,
  Search,
  Plus,
  Check,
  X,
  Clock,
  AlertTriangle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCcw,
  Eye,
  Video,
  MapPin,
  User,
  Mail,
  Phone,
  FileText,
  Activity,
} from 'lucide-react'
import { toast } from 'sonner'

// ─── Types ──────────────────────────────────────────────────────────────────

interface Appointment {
  id: string
  patientId?: string | null
  patientName: string
  patientEmail: string
  patientPhone: string
  service: string
  date: string
  timeSlot: string
  status: string
  type: string
  notes?: string | null
  isEmergency: boolean
  roomId?: string | null
  createdAt: string
  updatedAt: string
}

interface AppointmentDetail extends Appointment {
  patient?: {
    id: string
    name: string
    email: string
    phone: string
    age?: number | null
    gender?: string | null
    bloodGroup?: string | null
    medicalHistory?: string | null
  } | null
  bill?: {
    id: string
    invoiceNumber: string
    total: string
    status: string
  } | null
}

// ─── Constants ──────────────────────────────────────────────────────────────

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: 'NO_SHOW', label: 'No Show' },
] as const

const STATUS_BADGE_MAP: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-yellow-200',
  CONFIRMED: 'bg-blue-100 text-blue-800 hover:bg-blue-100 border-blue-200',
  IN_PROGRESS: 'bg-purple-100 text-purple-800 hover:bg-purple-100 border-purple-200',
  COMPLETED: 'bg-green-100 text-green-800 hover:bg-green-100 border-green-200',
  CANCELLED: 'bg-red-100 text-red-800 hover:bg-red-100 border-red-200',
  NO_SHOW: 'bg-gray-100 text-gray-700 hover:bg-gray-100 border-gray-200',
}

const SERVICES = [
  'Dental Implant',
  'Basal Implant',
  'Smile Design',
  'Root Canal Treatment',
  'Teeth Whitening',
  'Braces & Aligners',
  'Dental Crown',
  'Dental Bridge',
  'Dentures',
  'Tooth Extraction',
  'Routine Checkup',
  'Cosmetic Consultation',
  'Gum Treatment',
  'Pediatric Dentistry',
  'Oral Surgery',
]

const TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM',
  '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM',
]

const emptyForm = {
  patientName: '',
  patientEmail: '',
  patientPhone: '',
  service: '',
  date: '',
  timeSlot: '',
  type: 'in-person',
  notes: '',
  isEmergency: false,
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  // Dialogs
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showDetailDialog, setShowDetailDialog] = useState(false)
  const [selectedApt, setSelectedApt] = useState<AppointmentDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null)

  // Debounced search
  const [searchInput, setSearchInput] = useState('')

  // ─── Fetch Appointments ────────────────────────────────────────────────

  const fetchAppointments = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        search: searchQuery,
        status: statusFilter === 'all' ? '' : statusFilter,
      })
      const res = await fetch(`/api/admin/appointments?${params}`)
      if (res.ok) {
        const data = await res.json()
        setAppointments(data.appointments || data.data || [])
        setTotal(data.total || 0)
        setTotalPages(data.totalPages || Math.ceil((data.total || 0) / 10))
      }
    } catch {
      toast.error('Failed to fetch appointments')
    } finally {
      setLoading(false)
    }
  }, [page, searchQuery, statusFilter])

  useEffect(() => { fetchAppointments() }, [fetchAppointments])

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  // ─── Status Badge ──────────────────────────────────────────────────────

  const getStatusBadge = (status: string) => (
    <Badge
      variant="secondary"
      className={`${STATUS_BADGE_MAP[status] || STATUS_BADGE_MAP.PENDING} text-xs font-medium border`}
    >
      {status.replace(/_/g, ' ')}
    </Badge>
  )

  // ─── Update Status ─────────────────────────────────────────────────────

  const updateStatus = async (id: string, newStatus: string, label?: string) => {
    setUpdatingStatus(id)
    try {
      const res = await fetch(`/api/admin/appointments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (res.ok) {
        toast.success(`Appointment ${label || newStatus.toLowerCase()}`)
        fetchAppointments()
        // Also refresh detail dialog if open
        if (selectedApt?.id === id) {
          setSelectedApt(prev => prev ? { ...prev, status: newStatus } : null)
        }
      } else {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Failed to update status')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setUpdatingStatus(null)
    }
  }

  // ─── Create Appointment ────────────────────────────────────────────────

  const handleAdd = async () => {
    if (!formData.patientName || !formData.patientEmail || !formData.patientPhone || !formData.service || !formData.date || !formData.timeSlot) {
      toast.error('Please fill all required fields')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/admin/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        toast.success('Appointment created successfully')
        setShowAddDialog(false)
        setFormData(emptyForm)
        fetchAppointments()
      } else {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Failed to create appointment')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  // ─── View Details ──────────────────────────────────────────────────────

  const openDetails = async (apt: Appointment) => {
    setDetailLoading(true)
    setShowDetailDialog(true)
    try {
      const res = await fetch(`/api/admin/appointments/${apt.id}`)
      if (res.ok) {
        const data = await res.json()
        setSelectedApt(data.appointment || data.data)
      } else {
        setSelectedApt(apt)
      }
    } catch {
      setSelectedApt(apt)
    } finally {
      setDetailLoading(false)
    }
  }

  // ─── Format Date ───────────────────────────────────────────────────────

  const formatDate = (dateStr: string) => {
    if (!dateStr) return ''
    try {
      const date = new Date(dateStr + 'T00:00:00')
      return date.toLocaleDateString('en-IN', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })
    } catch {
      return dateStr
    }
  }

  // ─── Get Available Actions ─────────────────────────────────────────────

  const getAvailableActions = (status: string) => {
    switch (status) {
      case 'PENDING':
        return [
          { label: 'Approve', status: 'CONFIRMED', icon: Check, color: 'text-green-600 hover:bg-green-50' },
          { label: 'Cancel', status: 'CANCELLED', icon: X, color: 'text-red-500 hover:bg-red-50' },
        ]
      case 'CONFIRMED':
        return [
          { label: 'Start', status: 'IN_PROGRESS', icon: Activity, color: 'text-purple-600 hover:bg-purple-50' },
          { label: 'Cancel', status: 'CANCELLED', icon: X, color: 'text-red-500 hover:bg-red-50' },
        ]
      case 'IN_PROGRESS':
        return [
          { label: 'Complete', status: 'COMPLETED', icon: Check, color: 'text-green-600 hover:bg-green-50' },
          { label: 'No Show', status: 'NO_SHOW', icon: X, color: 'text-gray-500 hover:bg-gray-50' },
        ]
      case 'COMPLETED':
      case 'CANCELLED':
      case 'NO_SHOW':
        return []
      default:
        return []
    }
  }

  // ─── Status Filter Count ───────────────────────────────────────────────

  const filterLabel = (key: string, label: string) => {
    if (key === 'all') return `${label} (${total})`
    return label
  }

  // ─── Render ────────────────────────────────────────────────────────────

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Appointment Management</h1>
          <p className="text-gray-500 text-sm mt-1">Manage and track all patient appointments</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => { setLoading(true); fetchAppointments() }}>
            <RefreshCcw className="h-4 w-4 mr-2" />Refresh
          </Button>
          <Button onClick={() => { setFormData(emptyForm); setShowAddDialog(true) }} className="bg-emerald-600 hover:bg-emerald-700">
            <Plus className="h-4 w-4 mr-2" />New Appointment
          </Button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="w-full overflow-x-auto">
        <Tabs value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
          <TabsList className="h-auto flex-wrap gap-1 bg-gray-100 p-1.5">
            {STATUS_TABS.map((tab) => (
              <TabsTrigger
                key={tab.key}
                value={tab.key}
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-gray-900 text-gray-600 text-xs sm:text-sm px-3 py-1.5"
              >
                {filterLabel(tab.key, tab.label)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Search */}
      <Card className="bg-white border-slate-200">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by patient name, email, phone, or service..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
            />
          </div>
        </CardContent>
      </Card>

      {/* Appointments Table */}
      <Card className="bg-white border-slate-200">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
              <span className="ml-3 text-gray-500">Loading appointments...</span>
            </div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              <CalendarDays className="h-16 w-16 mx-auto mb-4 opacity-40" />
              <p className="text-lg font-medium text-gray-500">No appointments found</p>
              <p className="text-sm mt-1">
                {statusFilter !== 'all'
                  ? `No ${statusFilter.replace(/_/g, ' ').toLowerCase()} appointments`
                  : 'Try adjusting your search or filters'}
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => { setFormData(emptyForm); setShowAddDialog(true) }}
              >
                <Plus className="h-4 w-4 mr-2" />Create First Appointment
              </Button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-200 hover:bg-transparent">
                      <TableHead className="text-slate-500 font-medium">Patient</TableHead>
                      <TableHead className="text-slate-500 font-medium">Service</TableHead>
                      <TableHead className="text-slate-500 font-medium hidden md:table-cell">Date</TableHead>
                      <TableHead className="text-slate-500 font-medium hidden lg:table-cell">Time</TableHead>
                      <TableHead className="text-slate-500 font-medium hidden sm:table-cell">Type</TableHead>
                      <TableHead className="text-slate-500 font-medium">Status</TableHead>
                      <TableHead className="text-slate-500 font-medium text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appointments.map((apt) => {
                      const actions = getAvailableActions(apt.status)
                      const isUpdating = updatingStatus === apt.id
                      return (
                        <TableRow
                          key={apt.id}
                          className={`group hover:bg-gray-50 transition-colors ${apt.isEmergency ? 'border-l-4 border-l-red-500 bg-red-50/40' : ''}`}
                        >
                          {/* Patient */}
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${apt.isEmergency ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                {apt.patientName.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-gray-900 truncate flex items-center gap-1.5">
                                  {apt.patientName}
                                  {apt.isEmergency && (
                                    <Badge className="bg-red-100 text-red-700 text-[10px] px-1.5 py-0 border-red-200">
                                      <AlertTriangle className="h-3 w-3 mr-0.5" />Emergency
                                    </Badge>
                                  )}
                                </p>
                                <p className="text-xs text-gray-500 truncate">{apt.patientEmail}</p>
                              </div>
                            </div>
                          </TableCell>

                          {/* Service */}
                          <TableCell className="text-gray-600 text-sm max-w-[150px] truncate">
                            {apt.service}
                          </TableCell>

                          {/* Date */}
                          <TableCell className="hidden md:table-cell text-gray-600 text-sm">
                            {formatDate(apt.date)}
                          </TableCell>

                          {/* Time */}
                          <TableCell className="hidden lg:table-cell text-gray-600 text-sm">
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3 text-gray-400" />
                              {apt.timeSlot}
                            </div>
                          </TableCell>

                          {/* Type */}
                          <TableCell className="hidden sm:table-cell">
                            <Badge variant="outline" className="text-xs font-normal">
                              {apt.type === 'video-consultation' ? (
                                <><Video className="h-3 w-3 mr-1" />Video</>
                              ) : (
                                <><MapPin className="h-3 w-3 mr-1" />In-person</>
                              )}
                            </Badge>
                          </TableCell>

                          {/* Status */}
                          <TableCell>
                            {getStatusBadge(apt.status)}
                          </TableCell>

                          {/* Actions */}
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-0.5">
                              {actions.map((action) => (
                                <Button
                                  key={action.status}
                                  variant="ghost"
                                  size="sm"
                                  className={`h-8 px-2 text-xs ${action.color}`}
                                  onClick={() => updateStatus(apt.id, action.status, action.label.toLowerCase())}
                                  disabled={isUpdating}
                                  title={action.label}
                                >
                                  {isUpdating ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <action.icon className="h-3.5 w-3.5 mr-1" />
                                  )}
                                  <span className="hidden xl:inline">{action.label}</span>
                                </Button>
                              ))}
                              {apt.roomId && apt.status === 'CONFIRMED' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2 text-xs text-blue-600 hover:bg-blue-50"
                                  onClick={() => window.open(`/room/${apt.roomId}`, '_blank')}
                                  title="Start Video Session"
                                >
                                  <Video className="h-3.5 w-3.5 mr-1" />
                                  <span className="hidden xl:inline">Video Call</span>
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-xs text-gray-500 hover:bg-gray-100"
                                onClick={() => openDetails(apt)}
                                title="View Details"
                              >
                                <Eye className="h-3.5 w-3.5 mr-1" />
                                <span className="hidden xl:inline">Details</span>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <Separator />
              <div className="flex items-center justify-between p-4">
                <p className="text-sm text-gray-500">
                  Showing {appointments.length} of {total} appointment{total !== 1 ? 's' : ''}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-gray-600 min-w-[80px] text-center">
                    Page {page} of {Math.max(totalPages, 1)}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ─── New Appointment Dialog ──────────────────────────────────────── */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <CalendarDays className="h-5 w-5 text-emerald-600" />
              New Appointment
            </DialogTitle>
            <DialogDescription className="text-slate-500">Schedule a new patient appointment</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {/* Patient Info */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">Patient Information</p>
              <div className="space-y-2">
                <Label htmlFor="patientName">Patient Name <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="patientName"
                    value={formData.patientName}
                    onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                    placeholder="Full name"
                    className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="patientEmail">Email <span className="text-red-500">*</span></Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="patientEmail"
                      type="email"
                      value={formData.patientEmail}
                      onChange={(e) => setFormData({ ...formData, patientEmail: e.target.value })}
                      placeholder="email@example.com"
                      className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="patientPhone">Phone <span className="text-red-500">*</span></Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="patientPhone"
                      value={formData.patientPhone}
                      onChange={(e) => setFormData({ ...formData, patientPhone: e.target.value })}
                      placeholder="+91 XXXXX XXXXX"
                      className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Appointment Details */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">Appointment Details</p>

              <div className="space-y-2">
                <Label>Service <span className="text-red-500">*</span></Label>
                <Select value={formData.service} onValueChange={(v) => setFormData({ ...formData, service: v })}>
                  <SelectTrigger className="bg-white border-slate-200 text-slate-900"><SelectValue placeholder="Select a service" /></SelectTrigger>
                  <SelectContent className="bg-white border-slate-200">
                    {SERVICES.map(s => <SelectItem key={s} value={s} className="text-slate-900 focus:bg-blue-50">{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Date <span className="text-red-500">*</span></Label>
                  <Input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                    className="bg-white border-slate-200 text-slate-900"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Time Slot <span className="text-red-500">*</span></Label>
                  <Select value={formData.timeSlot} onValueChange={(v) => setFormData({ ...formData, timeSlot: v })}>
                    <SelectTrigger className="bg-white border-slate-200 text-slate-900"><SelectValue placeholder="Select time" /></SelectTrigger>
                  <SelectContent className="bg-white border-slate-200">
                    {TIME_SLOTS.map(t => <SelectItem key={t} value={t} className="text-slate-900 focus:bg-blue-50">{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Appointment Type</Label>
                <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
                  <SelectTrigger className="bg-white border-slate-200 text-slate-900"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-white border-slate-200">
                    <SelectItem value="in-person" className="text-slate-900 focus:bg-blue-50">
                      <span className="flex items-center gap-2"><MapPin className="h-4 w-4" />In-person Visit</span>
                    </SelectItem>
                    <SelectItem value="video-consultation" className="text-slate-900 focus:bg-blue-50">
                      <span className="flex items-center gap-2"><Video className="h-4 w-4" />Video Consultation</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            {/* Additional Options */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="isEmergency"
                  checked={formData.isEmergency}
                  onCheckedChange={(checked) => setFormData({ ...formData, isEmergency: checked === true })}
                  className="data-[state=checked]:bg-red-600 data-[state=checked]:border-red-600"
                />
                <Label htmlFor="isEmergency" className="text-sm flex items-center gap-1.5 cursor-pointer">
                  <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
                  Mark as Emergency
                </Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Additional notes or special instructions..."
                  rows={3}
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Appointment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Appointment Details Dialog ──────────────────────────────────── */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          {detailLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              <span className="ml-2 text-gray-500">Loading details...</span>
            </div>
          ) : selectedApt ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-emerald-600" />
                  Appointment Details
                </DialogTitle>
                <DialogDescription>
                  {selectedApt.isEmergency && (
                    <Badge className="bg-red-100 text-red-700 border-red-200 mr-2">
                      <AlertTriangle className="h-3 w-3 mr-1" />Emergency
                    </Badge>
                  )}
                  ID: {selectedApt.id.slice(-8).toUpperCase()}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                {/* Status */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Status</span>
                  {getStatusBadge(selectedApt.status)}
                </div>

                <Separator />

                {/* Patient Info */}
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-700">Patient Information</p>
                  <div className="grid grid-cols-1 gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-400 shrink-0" />
                      <span className="text-gray-500">Name:</span>
                      <span className="font-medium text-gray-900">{selectedApt.patientName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-gray-400 shrink-0" />
                      <span className="text-gray-500">Email:</span>
                      <span className="text-gray-900">{selectedApt.patientEmail}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-400 shrink-0" />
                      <span className="text-gray-500">Phone:</span>
                      <span className="text-gray-900">{selectedApt.patientPhone}</span>
                    </div>
                    {selectedApt.patient?.age && (
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-gray-400 shrink-0" />
                        <span className="text-gray-500">Age/Gender:</span>
                        <span className="text-gray-900">{selectedApt.patient.age} yrs{selectedApt.patient.gender ? `, ${selectedApt.patient.gender}` : ''}</span>
                      </div>
                    )}
                    {selectedApt.patient?.bloodGroup && (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500 ml-6">Blood Group:</span>
                        <span className="font-medium text-red-600">{selectedApt.patient.bloodGroup}</span>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Appointment Info */}
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-700">Appointment Information</p>
                  <div className="grid grid-cols-1 gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-gray-400 shrink-0" />
                      <span className="text-gray-500">Date:</span>
                      <span className="font-medium text-gray-900">{formatDate(selectedApt.date)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-gray-400 shrink-0" />
                      <span className="text-gray-500">Time:</span>
                      <span className="text-gray-900">{selectedApt.timeSlot}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedApt.type === 'video-consultation' ? (
                        <Video className="h-4 w-4 text-gray-400 shrink-0" />
                      ) : (
                        <MapPin className="h-4 w-4 text-gray-400 shrink-0" />
                      )}
                      <span className="text-gray-500">Type:</span>
                      <span className="text-gray-900">
                        {selectedApt.type === 'video-consultation' ? 'Video Consultation' : 'In-person Visit'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-gray-400 shrink-0" />
                      <span className="text-gray-500">Service:</span>
                      <span className="font-medium text-gray-900">{selectedApt.service}</span>
                    </div>
                  </div>
                </div>

                {/* Notes */}
                {selectedApt.notes && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-gray-700">Notes</p>
                      <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{selectedApt.notes}</p>
                    </div>
                  </>
                )}

                {/* Patient Medical History */}
                {selectedApt.patient?.medicalHistory && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-gray-700">Medical History</p>
                      <p className="text-sm text-gray-600 bg-amber-50 rounded-lg p-3 border border-amber-100">
                        {selectedApt.patient.medicalHistory}
                      </p>
                    </div>
                  </>
                )}

                {/* Bill Info */}
                {selectedApt.bill && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-gray-700">Billing</p>
                      <div className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                        <div>
                          <p className="text-sm font-medium">Invoice: {selectedApt.bill.invoiceNumber}</p>
                          <p className="text-xs text-gray-500">Status: {selectedApt.bill.status}</p>
                        </div>
                        <p className="font-semibold text-gray-900">₹{Number(selectedApt.bill.total).toLocaleString()}</p>
                      </div>
                    </div>
                  </>
                )}

                <Separator />

                {/* Quick Actions */}
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-700">Quick Actions</p>
                  <div className="flex flex-wrap gap-2">
                    {getAvailableActions(selectedApt.status).map((action) => (
                      <Button
                        key={action.status}
                        variant="outline"
                        size="sm"
                        className={`${action.color} border`}
                        onClick={() => {
                          updateStatus(selectedApt.id, action.status, action.label.toLowerCase())
                        }}
                        disabled={updatingStatus === selectedApt.id}
                      >
                        {updatingStatus === selectedApt.id ? (
                          <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                        ) : (
                          <action.icon className="h-4 w-4 mr-1.5" />
                        )}
                        {action.label}
                      </Button>
                    ))}
                    {getAvailableActions(selectedApt.status).length === 0 && (
                      <p className="text-sm text-gray-400 italic">No actions available for this status</p>
                    )}
                  </div>
                </div>

                {/* Metadata */}
                <div className="flex items-center justify-between text-xs text-gray-400 pt-2">
                  <span>Created: {new Date(selectedApt.createdAt).toLocaleString()}</span>
                  <span>Updated: {new Date(selectedApt.updatedAt).toLocaleString()}</span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <p>Failed to load appointment details</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
