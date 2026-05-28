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
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import {
  UserCog,
  Plus,
  Edit,
  Trash2,
  Search,
  Loader2,
  RefreshCcw,
  Mail,
  Phone,
  Building2,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Stethoscope,
  Calendar,
  IndianRupee,
  Camera,
} from 'lucide-react'
import { toast } from 'sonner'

// ─── Types ──────────────────────────────────────────────────────────────────

interface StaffMember {
  id: string
  name: string
  email: string
  phone: string
  role: string
  department?: string | null
  specialization?: string | null
  joinDate?: string | null
  salary?: string | null
  avatar?: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

// ─── Constants ──────────────────────────────────────────────────────────────

const ROLE_TABS = [
  { key: 'all', label: 'All' },
  { key: 'dentist', label: 'Dentist' },
  { key: 'hygienist', label: 'Hygienist' },
  { key: 'assistant', label: 'Assistant' },
  { key: 'receptionist', label: 'Receptionist' },
  { key: 'manager', label: 'Manager' },
] as const

const ROLES = ['dentist', 'hygienist', 'assistant', 'receptionist', 'manager'] as const

const ROLE_BADGE_MAP: Record<string, string> = {
  dentist: 'bg-blue-100 text-blue-700 border-blue-200',
  hygienist: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  assistant: 'bg-purple-100 text-purple-700 border-purple-200',
  receptionist: 'bg-amber-100 text-amber-700 border-amber-200',
  manager: 'bg-red-100 text-red-700 border-red-200',
}

const ROLE_ICON_MAP: Record<string, string> = {
  dentist: '🦷',
  hygienist: '✨',
  assistant: '🤝',
  receptionist: '📋',
  manager: '👔',
}

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  role: 'dentist',
  department: '',
  specialization: '',
  joinDate: '',
  salary: '',
  avatar: '',
  isActive: true,
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function AdminStaff() {
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchDebounce, setSearchDebounce] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 10

  // Dialog states
  const [showFormDialog, setShowFormDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null)
  const [deletingStaff, setDeletingStaff] = useState<StaffMember | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // ─── Fetch Staff ──────────────────────────────────────────────────────

  const fetchStaff = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        search: searchDebounce,
        role: roleFilter === 'all' ? '' : roleFilter,
      })
      const res = await fetch(`/api/admin/staff?${params}`)
      if (res.ok) {
        const data = await res.json()
        setStaff(data.staff || data.data || [])
        setTotal(data.total || 0)
        setTotalPages(Math.ceil((data.total || 0) / limit))
      } else {
        toast.error('Failed to fetch staff')
      }
    } catch {
      toast.error('Failed to fetch staff')
    } finally {
      setLoading(false)
    }
  }, [page, searchDebounce, roleFilter])

  useEffect(() => {
    fetchStaff()
  }, [fetchStaff])

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounce(searchQuery)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // ─── Toggle Active ────────────────────────────────────────────────────

  const toggleActive = async (member: StaffMember) => {
    setTogglingId(member.id)
    try {
      const res = await fetch(`/api/admin/staff/${member.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !member.isActive }),
      })
      if (res.ok) {
        toast.success(member.isActive ? 'Staff member deactivated' : 'Staff member activated')
        fetchStaff()
      } else {
        toast.error('Failed to update status')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setTogglingId(null)
    }
  }

  // ─── Save Staff ────────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error('Name is required')
      return
    }
    if (!formData.email.trim()) {
      toast.error('Email is required')
      return
    }
    if (!formData.phone.trim()) {
      toast.error('Phone is required')
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        role: formData.role,
        department: formData.department || null,
        specialization: formData.specialization || null,
        joinDate: formData.joinDate || null,
        salary: formData.salary || null,
        avatar: formData.avatar || null,
        isActive: formData.isActive,
      }

      const url = editingStaff
        ? `/api/admin/staff/${editingStaff.id}`
        : '/api/admin/staff'
      const method = editingStaff ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        toast.success(editingStaff ? 'Staff updated successfully' : 'Staff added successfully')
        setShowFormDialog(false)
        setEditingStaff(null)
        setFormData(emptyForm)
        fetchStaff()
      } else {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Failed to save staff member')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // ─── Delete Staff ──────────────────────────────────────────────────────

  const handleDelete = async () => {
    if (!deletingStaff) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/staff/${deletingStaff.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        toast.success('Staff member deleted successfully')
        setShowDeleteDialog(false)
        setDeletingStaff(null)
        fetchStaff()
      } else {
        toast.error('Failed to delete staff member')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  // ─── Dialog Openers ────────────────────────────────────────────────────

  const openAdd = () => {
    setEditingStaff(null)
    setFormData(emptyForm)
    setShowFormDialog(true)
  }

  const openEdit = (member: StaffMember) => {
    setEditingStaff(member)
    setFormData({
      name: member.name,
      email: member.email,
      phone: member.phone,
      role: member.role,
      department: member.department || '',
      specialization: member.specialization || '',
      joinDate: member.joinDate || '',
      salary: member.salary || '',
      avatar: member.avatar || '',
      isActive: member.isActive,
    })
    setShowFormDialog(true)
  }

  const openDelete = (member: StaffMember) => {
    setDeletingStaff(member)
    setShowDeleteDialog(true)
  }

  // ─── Role Badge ────────────────────────────────────────────────────────

  const getRoleBadge = (role: string) => (
    <Badge
      variant="secondary"
      className={`capitalize text-xs border ${
        ROLE_BADGE_MAP[role] || 'bg-gray-100 text-gray-700 border-gray-200'
      }`}
    >
      <span className="mr-1">{ROLE_ICON_MAP[role] || '👤'}</span>
      {role}
    </Badge>
  )

  // ─── Format Date ────────────────────────────────────────────────────────

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-'
    try {
      return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    } catch {
      return dateStr
    }
  }

  // ─── Render ────────────────────────────────────────────────────────────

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
            Staff Management
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage your clinic team members and their roles
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLoading(true)
              fetchStaff()
            }}
          >
            <RefreshCcw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button
            onClick={openAdd}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Add Staff
          </Button>
        </div>
      </div>

      {/* ─── Role Filter Tabs ────────────────────────────────────────────── */}
      <div className="w-full overflow-x-auto">
        <Tabs
          value={roleFilter}
          onValueChange={(v) => {
            setRoleFilter(v)
            setPage(1)
            setLoading(true)
          }}
        >
          <TabsList className="h-auto flex-wrap gap-1 bg-gray-100 p-1.5">
            {ROLE_TABS.map((tab) => (
              <TabsTrigger
                key={tab.key}
                value={tab.key}
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-gray-900 text-gray-600 text-xs sm:text-sm px-3 py-1.5"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* ─── Search ──────────────────────────────────────────────────────── */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
            />
          </div>
        </CardContent>
      </Card>

      {/* ─── Staff Table ─────────────────────────────────────────────────── */}
      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2 text-slate-900">
            <UserCog className="h-5 w-5 text-blue-600" />
            Staff Members
            <Badge variant="secondary" className="ml-auto text-xs font-normal">
              {total} total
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
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-3" />
                  <p className="text-sm text-gray-500">Loading staff...</p>
                </div>
              </motion.div>
            ) : staff.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-20 text-gray-400"
              >
                <UserCog className="h-16 w-16 mx-auto mb-4 opacity-40" />
                <p className="text-lg font-medium text-gray-500">
                  No staff members found
                </p>
                <p className="text-sm mt-1">
                  {roleFilter !== 'all' || searchDebounce
                    ? 'Try adjusting your search or role filter'
                    : 'Add your first staff member to get started'}
                </p>
                <Button variant="outline" className="mt-4" onClick={openAdd}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add First Staff Member
                </Button>
              </motion.div>
            ) : (
              <motion.div
                key="table"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50/80 border-slate-200 hover:bg-slate-50">
                        <TableHead className="text-slate-500 font-semibold">Name</TableHead>
                        <TableHead className="text-slate-500 font-semibold hidden md:table-cell">
                          Email
                        </TableHead>
                        <TableHead className="text-slate-500 font-semibold hidden lg:table-cell">
                          Phone
                        </TableHead>
                        <TableHead className="text-slate-500 font-semibold">Role</TableHead>
                        <TableHead className="text-slate-500 font-semibold hidden sm:table-cell">
                          Department
                        </TableHead>
                        <TableHead className="text-slate-500 font-semibold">Status</TableHead>
                        <TableHead className="text-slate-500 font-semibold text-right">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {staff.map((member) => (
                        <TableRow
                          key={member.id}
                          className="hover:bg-gray-50/50 transition-colors"
                        >
                          {/* Name with Avatar */}
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-semibold text-blue-700 shrink-0">
                                {member.avatar ? (
                                  <img
                                    src={member.avatar}
                                    alt={member.name}
                                    className="w-8 h-8 rounded-full object-cover"
                                  />
                                ) : (
                                  member.name.charAt(0).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-gray-900 truncate text-sm">
                                  {member.name}
                                </p>
                                <p className="text-xs text-gray-500 truncate md:hidden">
                                  {member.email}
                                </p>
                              </div>
                            </div>
                          </TableCell>

                          {/* Email */}
                          <TableCell className="hidden md:table-cell text-gray-500 text-sm">
                            {member.email}
                          </TableCell>

                          {/* Phone */}
                          <TableCell className="hidden lg:table-cell text-gray-500 text-sm whitespace-nowrap">
                            {member.phone}
                          </TableCell>

                          {/* Role */}
                          <TableCell>{getRoleBadge(member.role)}</TableCell>

                          {/* Department */}
                          <TableCell className="hidden sm:table-cell text-gray-500 text-sm">
                            {member.department || '-'}
                          </TableCell>

                          {/* Status */}
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {togglingId === member.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />
                              ) : (
                                <Switch
                                  checked={member.isActive}
                                  onCheckedChange={() => toggleActive(member)}
                                  className="data-[state=checked]:bg-blue-600"
                                />
                              )}
                              <Badge
                                variant="secondary"
                                className={`text-xs ${
                                  member.isActive
                                    ? 'bg-green-100 text-green-700 hover:bg-green-100'
                                    : 'bg-red-100 text-red-700 hover:bg-red-100'
                                }`}
                              >
                                {member.isActive ? 'Active' : 'Inactive'}
                              </Badge>
                            </div>
                          </TableCell>

                          {/* Actions */}
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-blue-50"
                                onClick={() => openEdit(member)}
                                title="Edit staff member"
                              >
                                <Edit className="h-4 w-4 text-blue-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-red-50"
                                onClick={() => openDelete(member)}
                                title="Delete staff member"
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

                {/* ─── Pagination ──────────────────────────────────────── */}
                <Separator />
                <div className="flex items-center justify-between p-4">
                  <p className="text-sm text-gray-500">
                    Showing {Math.min((page - 1) * limit + 1, total)}-
                    {Math.min(page * limit, total)} of {total} staff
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
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* ─── Add/Edit Staff Dialog ───────────────────────────────────────── */}
      <Dialog open={showFormDialog} onOpenChange={setShowFormDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <UserCog className="h-5 w-5 text-blue-600" />
              {editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}
            </DialogTitle>
            <DialogDescription className="text-slate-500">
              {editingStaff
                ? 'Update the staff member details below'
                : 'Add a new team member to your clinic'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="s-name">
                Name <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <UserCog className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="s-name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Full name"
                  className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="s-email">
                  Email <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="s-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="email@clinic.com"
                    className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="s-phone">
                  Phone <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="s-phone"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    placeholder="+91 98765 43210"
                    className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Role & Department */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={formData.role}
                  onValueChange={(v) =>
                    setFormData({ ...formData, role: v })
                  }
                >
                  <SelectTrigger className="bg-white border-slate-200 text-slate-900">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-slate-200">
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r} className="text-slate-900 focus:bg-blue-50">
                        <span className="flex items-center gap-2">
                          <span>{ROLE_ICON_MAP[r]}</span>
                          {r.charAt(0).toUpperCase() + r.slice(1)}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="s-dept" className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-gray-400" />
                  Department
                </Label>
                <Input
                  id="s-dept"
                  value={formData.department}
                  onChange={(e) =>
                    setFormData({ ...formData, department: e.target.value })
                  }
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Specialization */}
            <div className="space-y-2">
              <Label htmlFor="s-spec" className="flex items-center gap-1.5">
                <Stethoscope className="h-3.5 w-3.5 text-gray-400" />
                Specialization
              </Label>
              <Input
                id="s-spec"
                value={formData.specialization}
                onChange={(e) =>
                  setFormData({ ...formData, specialization: e.target.value })
                }
                placeholder="e.g. Implantology, Endodontics"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Join Date & Salary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="s-join" className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-gray-400" />
                  Join Date
                </Label>
                <Input
                  id="s-join"
                  type="date"
                  value={formData.joinDate}
                  onChange={(e) =>
                    setFormData({ ...formData, joinDate: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="s-salary" className="flex items-center gap-1.5">
                  <IndianRupee className="h-3.5 w-3.5 text-gray-400" />
                  Salary
                </Label>
                <Input
                  id="s-salary"
                  value={formData.salary}
                  onChange={(e) =>
                    setFormData({ ...formData, salary: e.target.value })
                  }
                  placeholder="e.g. 50000"
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Avatar URL */}
            <div className="space-y-2">
              <Label htmlFor="s-avatar" className="flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 text-gray-400" />
                Avatar URL
              </Label>
              <Input
                id="s-avatar"
                value={formData.avatar}
                onChange={(e) =>
                  setFormData({ ...formData, avatar: e.target.value })
                }
                placeholder="https://example.com/avatar.jpg"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <Separator />

            {/* Active Toggle */}
            <div className="flex items-center gap-3">
              <Switch
                id="s-active"
                checked={formData.isActive}
                onCheckedChange={(v) =>
                  setFormData({ ...formData, isActive: v })
                }
                className="data-[state=checked]:bg-blue-600"
              />
              <Label htmlFor="s-active" className="cursor-pointer">
                {formData.isActive ? 'Active' : 'Inactive'}
              </Label>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowFormDialog(false)
                setEditingStaff(null)
              }}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingStaff ? 'Save Changes' : 'Add Staff'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Delete Confirmation Dialog ──────────────────────────────────── */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-white border-slate-200">
          <AlertDialogHeader>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 mb-2">
              <Trash2 className="h-6 w-6 text-red-600" />
            </div>
            <AlertDialogTitle className="text-center">
              Delete Staff Member
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center">
              Are you sure you want to remove{' '}
              <span className="font-semibold text-gray-900">
                {deletingStaff?.name}
              </span>
              ? This action cannot be undone. The staff member will be
              permanently removed from the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete Staff Member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  )
}
