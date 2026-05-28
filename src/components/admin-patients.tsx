'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import {
  Users,
  Search,
  Plus,
  Edit,
  Trash2,
  Eye,
  Loader2,
  UserPlus,
  Phone,
  Mail,
  MapPin,
  Heart,
  AlertTriangle,
  FileText,
  Calendar,
  Stethoscope,
  Droplets,
  ClipboardList,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Patient {
  id: string
  name: string
  email: string
  phone: string
  age?: number | null
  gender?: string | null
  address?: string | null
  bloodGroup?: string | null
  medicalHistory?: string | null
  allergies?: string | null
  emergencyContact?: string | null
  notes?: string | null
  status: string
  createdAt: string
  updatedAt: string
}

interface Appointment {
  id: string
  service: string
  date: string
  timeSlot: string
  status: string
  type: string
  isEmergency: boolean
  notes?: string | null
  createdAt: string
}

interface Prescription {
  id: string
  doctorName: string
  diagnosis: string
  medicines: string
  notes?: string | null
  date: string
  createdAt: string
}

interface PatientDetail extends Patient {
  appointments: Appointment[]
  prescriptions: Prescription[]
}

// ─── Empty Form ───────────────────────────────────────────────────────────────

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  age: '',
  gender: '',
  address: '',
  bloodGroup: '',
  medicalHistory: '',
  allergies: '',
  emergencyContact: '',
  notes: '',
  status: 'active',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return dateStr
  }
}

function getAppointmentStatusColor(status: string) {
  const colors: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    CONFIRMED: 'bg-blue-100 text-blue-800',
    IN_PROGRESS: 'bg-purple-100 text-purple-800',
    COMPLETED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-800',
    NO_SHOW: 'bg-gray-100 text-gray-800',
  }
  return colors[status] || 'bg-gray-100 text-gray-800'
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminPatients() {
  // Data state
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchDebounce, setSearchDebounce] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const limit = 10

  // Dialog state
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showViewDialog, setShowViewDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  // Selected patient & form
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [patientDetail, setPatientDetail] = useState<PatientDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // ─── Fetch Patients ───────────────────────────────────────────────────────

  const fetchPatients = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        search: searchDebounce,
        status: statusFilter === 'all' ? '' : statusFilter,
      })
      const res = await fetch(`/api/admin/patients?${params}`)
      if (res.ok) {
        const data = await res.json()
        setPatients(data.patients || data.data || [])
        setTotalRecords(data.total || 0)
        setTotalPages(Math.ceil((data.total || 0) / limit))
      } else {
        toast.error('Failed to fetch patients')
      }
    } catch {
      toast.error('Failed to fetch patients')
    } finally {
      setLoading(false)
    }
  }, [page, searchDebounce, statusFilter])

  useEffect(() => {
    fetchPatients()
  }, [fetchPatients])

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounce(searchQuery)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // ─── Fetch Patient Detail (for view dialog) ───────────────────────────────

  const fetchPatientDetail = useCallback(async (id: string) => {
    setDetailLoading(true)
    try {
      const res = await fetch(`/api/admin/patients/${id}`)
      if (res.ok) {
        const data = await res.json()
        setPatientDetail(data.patient || data.data || null)
      } else {
        toast.error('Failed to load patient details')
      }
    } catch {
      toast.error('Failed to load patient details')
    } finally {
      setDetailLoading(false)
    }
  }, [])

  // ─── CRUD Handlers ────────────────────────────────────────────────────────

  const handleAdd = async () => {
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      toast.error('Name, email, and phone are required')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/admin/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          age: formData.age ? Number(formData.age) : null,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Patient added successfully')
        setShowAddDialog(false)
        setFormData(emptyForm)
        fetchPatients()
      } else {
        toast.error(data.error || 'Failed to add patient')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = async () => {
    if (!selectedPatient) return
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      toast.error('Name, email, and phone are required')
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/patients/${selectedPatient.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          age: formData.age ? Number(formData.age) : null,
        }),
      })
      if (res.ok) {
        toast.success('Patient updated successfully')
        setShowEditDialog(false)
        setSelectedPatient(null)
        fetchPatients()
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to update patient')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedPatient) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/patients/${selectedPatient.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        toast.success('Patient deleted successfully')
        setShowDeleteDialog(false)
        setSelectedPatient(null)
        fetchPatients()
      } else {
        toast.error('Failed to delete patient')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  // ─── Dialog Openers ───────────────────────────────────────────────────────

  const openEdit = (patient: Patient) => {
    setSelectedPatient(patient)
    setFormData({
      name: patient.name,
      email: patient.email,
      phone: patient.phone,
      age: patient.age?.toString() || '',
      gender: patient.gender || '',
      address: patient.address || '',
      bloodGroup: patient.bloodGroup || '',
      medicalHistory: patient.medicalHistory || '',
      allergies: patient.allergies || '',
      emergencyContact: patient.emergencyContact || '',
      notes: patient.notes || '',
      status: patient.status,
    })
    setShowEditDialog(true)
  }

  const openView = (patient: Patient) => {
    setSelectedPatient(patient)
    setPatientDetail(null)
    setShowViewDialog(true)
    fetchPatientDetail(patient.id)
  }

  const openDelete = (patient: Patient) => {
    setSelectedPatient(patient)
    setShowDeleteDialog(true)
  }

  // ─── Pagination Helpers ───────────────────────────────────────────────────

  const getPageNumbers = () => {
    const pages: (number | 'ellipsis')[] = []
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i)
    } else {
      pages.push(1)
      if (page > 3) pages.push('ellipsis')
      const start = Math.max(2, page - 1)
      const end = Math.min(totalPages - 1, page + 1)
      for (let i = start; i <= end; i++) pages.push(i)
      if (page < totalPages - 2) pages.push('ellipsis')
      pages.push(totalPages)
    }
    return pages
  }

  // ─── Patient Form Component ───────────────────────────────────────────────

  const PatientForm = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
      <div className="space-y-2">
        <Label htmlFor="pf-name">
          Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="pf-name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Full name"
          className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pf-email">
          Email <span className="text-red-500">*</span>
        </Label>
        <Input
          id="pf-email"
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder="email@example.com"
          className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pf-phone">
          Phone <span className="text-red-500">*</span>
        </Label>
        <Input
          id="pf-phone"
          value={formData.phone}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          placeholder="+91 98765 43210"
          className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pf-age">Age</Label>
        <Input
          id="pf-age"
          type="number"
          min="0"
          max="150"
          value={formData.age}
          onChange={(e) => setFormData({ ...formData, age: e.target.value })}
          placeholder="Age"
          className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
        />
      </div>
      <div className="space-y-2">
        <Label>Gender</Label>
        <Select
          value={formData.gender}
          onValueChange={(v) => setFormData({ ...formData, gender: v })}
        >
          <SelectTrigger className="bg-white border-slate-200 text-slate-900">
            <SelectValue placeholder="Select gender" />
          </SelectTrigger>
          <SelectContent className="bg-white border-slate-200">
            <SelectItem value="Male" className="text-slate-900 focus:bg-blue-50">Male</SelectItem>
            <SelectItem value="Female" className="text-slate-900 focus:bg-blue-50">Female</SelectItem>
            <SelectItem value="Other" className="text-slate-900 focus:bg-blue-50">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Blood Group</Label>
        <Select
          value={formData.bloodGroup}
          onValueChange={(v) => setFormData({ ...formData, bloodGroup: v })}
        >
          <SelectTrigger className="bg-white border-slate-200 text-slate-900">
            <SelectValue placeholder="Select blood group" />
          </SelectTrigger>
          <SelectContent className="bg-white border-slate-200">
            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
              <SelectItem key={bg} value={bg} className="text-slate-900 focus:bg-blue-50">
                {bg}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="pf-address">Address</Label>
        <Input
          id="pf-address"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          placeholder="Full address"
          className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pf-emergency">Emergency Contact</Label>
        <Input
          id="pf-emergency"
          value={formData.emergencyContact}
          onChange={(e) =>
            setFormData({ ...formData, emergencyContact: e.target.value })
          }
          placeholder="Emergency contact number"
          className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
        />
      </div>
      <div className="space-y-2">
        <Label>Status</Label>
        <Select
          value={formData.status}
          onValueChange={(v) => setFormData({ ...formData, status: v })}
        >
          <SelectTrigger className="bg-white border-slate-200 text-slate-900">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-white border-slate-200">
            <SelectItem value="active" className="text-slate-900 focus:bg-blue-50">Active</SelectItem>
            <SelectItem value="inactive" className="text-slate-900 focus:bg-blue-50">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="pf-allergies">Allergies</Label>
        <Input
          id="pf-allergies"
          value={formData.allergies}
          onChange={(e) =>
            setFormData({ ...formData, allergies: e.target.value })
          }
          placeholder="Known allergies (comma separated)"
          className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
        />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="pf-medical">Medical History</Label>
        <Textarea
          id="pf-medical"
          value={formData.medicalHistory}
          onChange={(e) =>
            setFormData({ ...formData, medicalHistory: e.target.value })
          }
          placeholder="Relevant medical history"
          rows={2}
          className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
        />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="pf-notes">Notes</Label>
        <Textarea
          id="pf-notes"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          placeholder="Additional notes"
          rows={2}
          className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
        />
      </div>
    </div>
  )

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* ─── Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Patient Management
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage and track all patient records in your clinic
          </p>
        </div>
        <Button
          onClick={() => {
            setFormData(emptyForm)
            setShowAddDialog(true)
          }}
          className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
        >
          <UserPlus className="h-4 w-4 mr-2" />
          Add Patient
        </Button>
      </div>

      {/* ─── Search / Filter Bar ─────────────────────────────────────────── */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-full sm:w-44 bg-white border-slate-200 text-slate-900">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent className="bg-white border-slate-200">
                <SelectItem value="all" className="text-slate-900 focus:bg-blue-50">All Status</SelectItem>
                <SelectItem value="active" className="text-slate-900 focus:bg-blue-50">Active</SelectItem>
                <SelectItem value="inactive" className="text-slate-900 focus:bg-blue-50">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* ─── Patient Table ───────────────────────────────────────────────── */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2 text-slate-900">
            <Users className="h-5 w-5 text-emerald-600" />
            Patients
            <Badge variant="secondary" className="ml-auto text-xs font-normal">
              {totalRecords} total
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center justify-center py-20"
              >
                <div className="text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-emerald-600 mx-auto mb-3" />
                  <p className="text-sm text-gray-500">Loading patients...</p>
                </div>
              </motion.div>
            ) : patients.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-20 text-gray-400"
              >
                <Users className="h-16 w-16 mx-auto mb-4 opacity-40" />
                <p className="text-lg font-medium text-gray-500">
                  No patients found
                </p>
                <p className="text-sm mt-1">
                  {searchDebounce || statusFilter !== 'all'
                    ? 'Try adjusting your search or filters'
                    : 'Add your first patient to get started'}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="table"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {/* Table with horizontal scroll on mobile */}
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50/80 border-slate-200 hover:bg-slate-50">
                        <TableHead className="text-slate-500 font-semibold">Name</TableHead>
                        <TableHead className="text-slate-500 font-semibold">Email</TableHead>
                        <TableHead className="text-slate-500 font-semibold hidden md:table-cell">
                          Phone
                        </TableHead>
                        <TableHead className="text-slate-500 font-semibold hidden lg:table-cell">
                          Age
                        </TableHead>
                        <TableHead className="text-slate-500 font-semibold hidden lg:table-cell">
                          Gender
                        </TableHead>
                        <TableHead className="text-slate-500 font-semibold">Status</TableHead>
                        <TableHead className="text-slate-500 font-semibold text-right">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {patients.map((patient) => (
                        <TableRow
                          key={patient.id}
                          className="hover:bg-gray-50/50 transition-colors"
                        >
                          <TableCell className="font-medium text-gray-900 whitespace-nowrap">
                            {patient.name}
                          </TableCell>
                          <TableCell className="text-gray-500 text-sm">
                            {patient.email}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-gray-500 text-sm whitespace-nowrap">
                            {patient.phone}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-gray-500 text-sm">
                            {patient.age ?? '-'}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-gray-500 text-sm capitalize">
                            {patient.gender || '-'}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className={
                                patient.status === 'active'
                                  ? 'bg-green-100 text-green-700 hover:bg-green-100'
                                  : 'bg-red-100 text-red-700 hover:bg-red-100'
                              }
                            >
                              {patient.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-emerald-50"
                                onClick={() => openView(patient)}
                                title="View patient"
                              >
                                <Eye className="h-4 w-4 text-emerald-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-blue-50"
                                onClick={() => openEdit(patient)}
                                title="Edit patient"
                              >
                                <Edit className="h-4 w-4 text-blue-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-red-50"
                                onClick={() => openDelete(patient)}
                                title="Delete patient"
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* ─── Pagination ──────────────────────────────────────────── */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t bg-gray-50/30">
                  <p className="text-sm text-gray-500">
                    Showing {(page - 1) * limit + 1}-
                    {Math.min(page * limit, totalRecords)} of {totalRecords}{' '}
                    patients
                  </p>
                  {totalPages > 1 && (
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            href="#"
                            onClick={(e) => {
                              e.preventDefault()
                              if (page > 1) setPage(page - 1)
                            }}
                            className={
                              page <= 1
                                ? 'pointer-events-none opacity-50'
                                : 'cursor-pointer'
                            }
                          />
                        </PaginationItem>
                        {getPageNumbers().map((p, i) =>
                          p === 'ellipsis' ? (
                            <PaginationItem key={`ellipsis-${i}`}>
                              <span className="flex h-9 w-9 items-center justify-center text-gray-400">
                                ...
                              </span>
                            </PaginationItem>
                          ) : (
                            <PaginationItem key={p}>
                              <PaginationLink
                                href="#"
                                onClick={(e) => {
                                  e.preventDefault()
                                  setPage(p)
                                }}
                                isActive={page === p}
                                className="cursor-pointer"
                              >
                                {p}
                              </PaginationLink>
                            </PaginationItem>
                          )
                        )}
                        <PaginationItem>
                          <PaginationNext
                            href="#"
                            onClick={(e) => {
                              e.preventDefault()
                              if (page < totalPages) setPage(page + 1)
                            }}
                            className={
                              page >= totalPages
                                ? 'pointer-events-none opacity-50'
                                : 'cursor-pointer'
                            }
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* ─── Add Patient Dialog ──────────────────────────────────────────── */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <UserPlus className="h-5 w-5 text-emerald-600" />
              Add New Patient
            </DialogTitle>
            <DialogDescription className="text-slate-500">
              Enter the patient&apos;s details below. Fields marked with * are
              required.
            </DialogDescription>
          </DialogHeader>
          <PatientForm />
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowAddDialog(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAdd}
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Patient
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Edit Patient Dialog ─────────────────────────────────────────── */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <Edit className="h-5 w-5 text-blue-600" />
              Edit Patient
            </DialogTitle>
            <DialogDescription className="text-slate-500">
              Update patient information. Fields marked with * are required.
            </DialogDescription>
          </DialogHeader>
          <PatientForm />
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowEditDialog(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleEdit}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── View Patient Dialog ─────────────────────────────────────────── */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          {selectedPatient && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3 text-xl">
                  <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
                    <Users className="h-5 w-5 text-emerald-600" />
                  </div>
                  <div>
                    <div>{selectedPatient.name}</div>
                    <div className="text-sm font-normal text-gray-500 flex items-center gap-3 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {selectedPatient.email}
                      </span>
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {selectedPatient.phone}
                      </span>
                    </div>
                  </div>
                  <Badge
                    variant="secondary"
                    className={
                      selectedPatient.status === 'active'
                        ? 'bg-green-100 text-green-700 ml-auto'
                        : 'bg-red-100 text-red-700 ml-auto'
                    }
                  >
                    {selectedPatient.status}
                  </Badge>
                </DialogTitle>
              </DialogHeader>

              {detailLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
                  <span className="ml-2 text-sm text-gray-500">
                    Loading details...
                  </span>
                </div>
              ) : (
                <Tabs defaultValue="info" className="mt-2">
                  <TabsList className="grid w-full grid-cols-3 bg-slate-100">
                    <TabsTrigger value="info" className="gap-1.5 text-slate-600 data-[state=active]:bg-white data-[state=active]:text-slate-900">
                      <FileText className="h-3.5 w-3.5" />
                      Info
                    </TabsTrigger>
                    <TabsTrigger value="appointments" className="gap-1.5 text-slate-600 data-[state=active]:bg-white data-[state=active]:text-slate-900">
                      <Calendar className="h-3.5 w-3.5" />
                      Appointments
                    </TabsTrigger>
                    <TabsTrigger value="prescriptions" className="gap-1.5 text-slate-600 data-[state=active]:bg-white data-[state=active]:text-slate-900">
                      <ClipboardList className="h-3.5 w-3.5" />
                      Prescriptions
                    </TabsTrigger>
                  </TabsList>

                  {/* ─── Info Tab ──────────────────────────────────────── */}
                  <TabsContent value="info" className="mt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <InfoItem
                        icon={<Mail className="h-4 w-4" />}
                        label="Email"
                        value={selectedPatient.email}
                      />
                      <InfoItem
                        icon={<Phone className="h-4 w-4" />}
                        label="Phone"
                        value={selectedPatient.phone}
                      />
                      <InfoItem
                        icon={<Users className="h-4 w-4" />}
                        label="Age"
                        value={
                          selectedPatient.age
                            ? `${selectedPatient.age} years`
                            : '-'
                        }
                      />
                      <InfoItem
                        icon={<Heart className="h-4 w-4" />}
                        label="Gender"
                        value={selectedPatient.gender || '-'}
                      />
                      <InfoItem
                        icon={<Droplets className="h-4 w-4" />}
                        label="Blood Group"
                        value={selectedPatient.bloodGroup || '-'}
                        highlight={!!selectedPatient.bloodGroup}
                      />
                      <InfoItem
                        icon={<Phone className="h-4 w-4" />}
                        label="Emergency Contact"
                        value={selectedPatient.emergencyContact || '-'}
                      />
                      {selectedPatient.address && (
                        <InfoItem
                          icon={<MapPin className="h-4 w-4" />}
                          label="Address"
                          value={selectedPatient.address}
                          className="sm:col-span-2"
                        />
                      )}
                      {selectedPatient.allergies && (
                        <InfoItem
                          icon={<AlertTriangle className="h-4 w-4" />}
                          label="Allergies"
                          value={selectedPatient.allergies}
                          highlight
                          className="sm:col-span-2"
                        />
                      )}
                      {selectedPatient.medicalHistory && (
                        <InfoItem
                          icon={<Stethoscope className="h-4 w-4" />}
                          label="Medical History"
                          value={selectedPatient.medicalHistory}
                          className="sm:col-span-2"
                        />
                      )}
                      {selectedPatient.notes && (
                        <InfoItem
                          icon={<FileText className="h-4 w-4" />}
                          label="Notes"
                          value={selectedPatient.notes}
                          className="sm:col-span-2"
                        />
                      )}
                      <InfoItem
                        icon={<Clock className="h-4 w-4" />}
                        label="Registered"
                        value={formatDate(selectedPatient.createdAt)}
                      />
                      <InfoItem
                        icon={<Clock className="h-4 w-4" />}
                        label="Last Updated"
                        value={formatDate(selectedPatient.updatedAt)}
                      />
                    </div>
                  </TabsContent>

                  {/* ─── Appointments Tab ──────────────────────────────── */}
                  <TabsContent value="appointments" className="mt-4">
                    {patientDetail?.appointments &&
                    patientDetail.appointments.length > 0 ? (
                      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                        {patientDetail.appointments.map((appt) => (
                          <Card key={appt.id} className="shadow-none border">
                            <CardContent className="p-4">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                  <p className="font-medium text-sm text-gray-900">
                                    {appt.service}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-gray-500">
                                    <span className="flex items-center gap-1">
                                      <Calendar className="h-3 w-3" />
                                      {formatDate(appt.date)}
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" />
                                      {appt.timeSlot}
                                    </span>
                                    <span className="capitalize">{appt.type}</span>
                                    {appt.isEmergency && (
                                      <Badge
                                        variant="secondary"
                                        className="bg-red-100 text-red-700 text-xs"
                                      >
                                        Emergency
                                      </Badge>
                                    )}
                                  </div>
                                  {appt.notes && (
                                    <p className="text-xs text-gray-400 mt-1">
                                      {appt.notes}
                                    </p>
                                  )}
                                </div>
                                <Badge
                                  variant="secondary"
                                  className={getAppointmentStatusColor(
                                    appt.status
                                  )}
                                >
                                  {appt.status.replace('_', ' ')}
                                </Badge>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-400">
                        <Calendar className="h-10 w-10 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">No appointments found</p>
                      </div>
                    )}
                  </TabsContent>

                  {/* ─── Prescriptions Tab ─────────────────────────────── */}
                  <TabsContent value="prescriptions" className="mt-4">
                    {patientDetail?.prescriptions &&
                    patientDetail.prescriptions.length > 0 ? (
                      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                        {patientDetail.prescriptions.map((rx) => (
                          <Card key={rx.id} className="shadow-none border">
                            <CardContent className="p-4">
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                <div className="flex-1">
                                  <p className="font-medium text-sm text-gray-900">
                                    {rx.diagnosis}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-gray-500">
                                    <span>
                                      Dr. {rx.doctorName}
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <Calendar className="h-3 w-3" />
                                      {formatDate(rx.date)}
                                    </span>
                                  </div>
                                  {/* Medicines */}
                                  {rx.medicines && (
                                    <div className="mt-2">
                                      {(() => {
                                        try {
                                          const meds = JSON.parse(rx.medicines)
                                          if (Array.isArray(meds) && meds.length > 0) {
                                            return (
                                              <div className="flex flex-wrap gap-1.5">
                                                {meds.map(
                                                  (
                                                    med: { name?: string; dosage?: string; frequency?: string; duration?: string },
                                                    idx: number
                                                  ) => (
                                                    <Badge
                                                      key={idx}
                                                      variant="outline"
                                                      className="text-xs font-normal"
                                                    >
                                                      {med.name}
                                                      {med.dosage && ` - ${med.dosage}`}
                                                      {med.frequency && ` · ${med.frequency}`}
                                                      {med.duration && ` · ${med.duration}`}
                                                    </Badge>
                                                  )
                                                )}
                                              </div>
                                            )
                                          }
                                          return (
                                            <p className="text-xs text-gray-500">
                                              {rx.medicines}
                                            </p>
                                          )
                                        } catch {
                                          return (
                                            <p className="text-xs text-gray-500">
                                              {rx.medicines}
                                            </p>
                                          )
                                        }
                                      })()}
                                    </div>
                                  )}
                                  {rx.notes && (
                                    <p className="text-xs text-gray-400 mt-1">
                                      {rx.notes}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-400">
                        <ClipboardList className="h-10 w-10 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">No prescriptions found</p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Delete Confirmation Dialog ──────────────────────────────────── */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-white border-slate-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                <Trash2 className="h-4 w-4 text-red-600" />
              </div>
              Delete Patient
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-gray-900">
                {selectedPatient?.name}
              </span>
              ? This action cannot be undone. All associated appointments,
              prescriptions, and records will also be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {deleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete Patient
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  )
}

// ─── Info Item Sub-Component ────────────────────────────────────────────────

function InfoItem({
  icon,
  label,
  value,
  highlight = false,
  className = '',
}: {
  icon: React.ReactNode
  label: string
  value: string
  highlight?: boolean
  className?: string
}) {
  return (
    <div
      className={`flex items-start gap-3 p-3 rounded-lg bg-gray-50 ${className}`}
    >
      <div className="mt-0.5 text-gray-400">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 mb-0.5">{label}</p>
        <p
          className={`text-sm font-medium break-words ${
            highlight ? 'text-red-600' : 'text-gray-900'
          }`}
        >
          {value}
        </p>
      </div>
    </div>
  )
}
