'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import {
  Receipt,
  Plus,
  Eye,
  Search,
  Loader2,
  IndianRupee,
  TrendingUp,
  CreditCard,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCcw,
  Trash2,
  CheckCircle2,
  Download,
  X,
  Package,
} from 'lucide-react'
import { toast } from 'sonner'

// ─── Types ──────────────────────────────────────────────────────────────────

interface LineItem {
  name: string
  price: number
  qty: number
}

interface Invoice {
  id: string
  invoiceNumber: string
  patientId?: string | null
  appointmentId?: string | null
  patientName: string
  items: string
  subtotal: string
  tax: string
  discount: string
  total: string
  status: string
  paymentMethod?: string | null
  paidAmount: string
  dueDate?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
  patient?: {
    id: string
    name: string
    email: string
  } | null
}

interface InvoiceDetail extends Invoice {
  appointment?: {
    id: string
    service: string
    date: string
    timeSlot: string
  } | null
}

// ─── Constants ──────────────────────────────────────────────────────────────

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'paid', label: 'Paid' },
  { key: 'partially_paid', label: 'Partially Paid' },
  { key: 'overdue', label: 'Overdue' },
] as const

const STATUS_BADGE_MAP: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-yellow-200',
  paid: 'bg-green-100 text-green-800 hover:bg-green-100 border-green-200',
  partially_paid: 'bg-blue-100 text-blue-800 hover:bg-blue-100 border-blue-200',
  overdue: 'bg-red-100 text-red-800 hover:bg-red-100 border-red-200',
}

const emptyLineItem: LineItem = { name: '', price: 0, qty: 1 }

interface InvoiceForm {
  patientName: string
  appointmentId: string
  items: LineItem[]
  taxPercent: number
  discount: number
  paymentMethod: string
  dueDate: string
  notes: string
}

const emptyForm: InvoiceForm = {
  patientName: '',
  appointmentId: '',
  items: [{ ...emptyLineItem }],
  taxPercent: 0,
  discount: 0,
  paymentMethod: '',
  dueDate: '',
  notes: '',
}

// ─── Helpers ────────────────────────────────────────────────────────────────

const formatCurrency = (amount: number | string) => {
  const num = typeof amount === 'string' ? parseFloat(amount) || 0 : amount
  return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

const parseLineItems = (itemsStr: string): LineItem[] => {
  try {
    return JSON.parse(itemsStr)
  } catch {
    return []
  }
}

const calcSubtotal = (items: LineItem[]): number =>
  items.reduce((sum, item) => sum + item.price * item.qty, 0)

// ─── Component ──────────────────────────────────────────────────────────────

export default function AdminBilling() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  // Dialogs
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showDetailDialog, setShowDetailDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceDetail | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [formData, setFormData] = useState<InvoiceForm>({ ...emptyForm, items: [{ ...emptyLineItem }] })
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [markingPaid, setMarkingPaid] = useState<string | null>(null)

  // Debounced search
  const [searchInput, setSearchInput] = useState('')

  // ─── Fetch Invoices ───────────────────────────────────────────────────

  const fetchInvoices = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        search: searchQuery,
        status: statusFilter === 'all' ? '' : statusFilter,
      })
      const res = await fetch(`/api/admin/bills?${params}`)
      if (res.ok) {
        const data = await res.json()
        setInvoices(data.bills || data.data || [])
        setTotal(data.total || 0)
        setTotalPages(Math.ceil((data.total || 0) / 10))
      }
    } catch {
      toast.error('Failed to fetch invoices')
    } finally {
      setLoading(false)
    }
  }, [page, searchQuery, statusFilter])

  useEffect(() => { fetchInvoices() }, [fetchInvoices])

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  // ─── Computed Summary ─────────────────────────────────────────────────

  // For summary cards, compute from all loaded invoices
  const totalRevenue = invoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0)
  const paidAmount = invoices.filter(i => i.status === 'paid').reduce((sum, inv) => sum + Number(inv.paidAmount || 0), 0)
  const pendingAmount = invoices.filter(i => i.status === 'pending' || i.status === 'partially_paid').reduce((sum, inv) => sum + (Number(inv.total || 0) - Number(inv.paidAmount || 0)), 0)
  const overdueAmount = invoices.filter(i => i.status === 'overdue').reduce((sum, inv) => sum + Number(inv.total || 0), 0)

  // ─── Status Badge ─────────────────────────────────────────────────────

  const getStatusBadge = (status: string) => (
    <Badge
      variant="secondary"
      className={`${STATUS_BADGE_MAP[status] || STATUS_BADGE_MAP.pending} text-xs font-medium border capitalize`}
    >
      {status.replace(/_/g, ' ')}
    </Badge>
  )

  // ─── Form Calculations ────────────────────────────────────────────────

  const subtotal = calcSubtotal(formData.items)
  const taxAmount = (subtotal * formData.taxPercent) / 100
  const totalAmount = Math.max(0, subtotal + taxAmount - formData.discount)

  // ─── Line Item Management ─────────────────────────────────────────────

  const addLineItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { ...emptyLineItem }],
    }))
  }

  const removeLineItem = (index: number) => {
    if (formData.items.length <= 1) {
      toast.error('At least one line item is required')
      return
    }
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }))
  }

  const updateLineItem = (index: number, field: keyof LineItem, value: string | number) => {
    setFormData(prev => {
      const newItems = [...prev.items]
      newItems[index] = { ...newItems[index], [field]: value }
      return { ...prev, items: newItems }
    })
  }

  // ─── Create Invoice ───────────────────────────────────────────────────

  const handleCreate = async () => {
    if (!formData.patientName.trim()) {
      toast.error('Patient name is required')
      return
    }
    const validItems = formData.items.filter(i => i.name.trim() && i.price > 0)
    if (validItems.length === 0) {
      toast.error('Add at least one valid line item with name and price')
      return
    }
    setSaving(true)
    try {
      const payload = {
        patientName: formData.patientName.trim(),
        appointmentId: formData.appointmentId.trim() || undefined,
        items: JSON.stringify(validItems),
        subtotal: String(Math.round(subtotal * 100) / 100),
        tax: String(Math.round(taxAmount * 100) / 100),
        discount: String(formData.discount),
        total: String(Math.round(totalAmount * 100) / 100),
        status: 'pending',
        paymentMethod: formData.paymentMethod || null,
        paidAmount: '0',
        dueDate: formData.dueDate || null,
        notes: formData.notes.trim() || null,
      }
      const res = await fetch('/api/admin/bills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        toast.success('Invoice generated successfully')
        setShowAddDialog(false)
        setFormData({ ...emptyForm, items: [{ ...emptyLineItem }] })
        fetchInvoices()
      } else {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Failed to generate invoice')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  // ─── Mark as Paid ─────────────────────────────────────────────────────

  const handleMarkAsPaid = async (invoice: Invoice) => {
    setMarkingPaid(invoice.id)
    try {
      const res = await fetch(`/api/admin/bills/${invoice.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'paid',
          paidAmount: invoice.total,
          paymentMethod: invoice.paymentMethod || 'cash',
        }),
      })
      if (res.ok) {
        toast.success('Invoice marked as paid')
        fetchInvoices()
        // Update detail dialog if open
        if (selectedInvoice?.id === invoice.id) {
          setSelectedInvoice(prev => prev ? { ...prev, status: 'paid', paidAmount: prev.total } : null)
        }
      } else {
        toast.error('Failed to update payment status')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setMarkingPaid(null)
    }
  }

  // ─── Delete Invoice ───────────────────────────────────────────────────

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/bills/${deleteTarget.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        toast.success('Invoice deleted')
        setShowDeleteDialog(false)
        setDeleteTarget(null)
        fetchInvoices()
      } else {
        // The API might not support DELETE, handle gracefully
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Failed to delete invoice')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setDeleting(false)
    }
  }

  // ─── View Invoice Detail ──────────────────────────────────────────────

  const openDetail = async (inv: Invoice) => {
    setDetailLoading(true)
    setShowDetailDialog(true)
    try {
      const res = await fetch(`/api/admin/bills/${inv.id}`)
      if (res.ok) {
        const data = await res.json()
        setSelectedInvoice(data.bill || data.data)
      } else {
        setSelectedInvoice(inv)
      }
    } catch {
      setSelectedInvoice(inv)
    } finally {
      setDetailLoading(false)
    }
  }

  // ─── Update Payment Status ────────────────────────────────────────────

  const updatePaymentStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/bills/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (res.ok) {
        toast.success('Payment status updated')
        fetchInvoices()
        if (selectedInvoice?.id === id) {
          setSelectedInvoice(prev => prev ? { ...prev, status } : null)
        }
      } else {
        toast.error('Failed to update status')
      }
    } catch {
      toast.error('Network error')
    }
  }

  // ─── Download as Text ─────────────────────────────────────────────────

  const downloadInvoice = (inv: InvoiceDetail) => {
    const lineItems = parseLineItems(inv.items)
    let text = ''
    text += '═══════════════════════════════════════════════════\n'
    text += '              INFINITY INDIA DENTAL CLINIC          \n'
    text += '═══════════════════════════════════════════════════\n\n'
    text += `Invoice Number : ${inv.invoiceNumber}\n`
    text += `Patient Name   : ${inv.patientName}\n`
    text += `Date           : ${new Date(inv.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}\n`
    if (inv.dueDate) text += `Due Date       : ${inv.dueDate}\n`
    text += `Status         : ${inv.status.replace(/_/g, ' ').toUpperCase()}\n`
    if (inv.paymentMethod) text += `Payment Method : ${inv.paymentMethod.replace(/_/g, ' ').toUpperCase()}\n`
    text += '\n───────────────────────────────────────────────────\n'
    text += 'ITEMS\n'
    text += '───────────────────────────────────────────────────\n'
    lineItems.forEach((item, i) => {
      text += `${i + 1}. ${item.name}\n`
      text += `   ${item.qty} x ${formatCurrency(item.price)} = ${formatCurrency(item.qty * item.price)}\n`
    })
    text += '───────────────────────────────────────────────────\n'
    text += `Subtotal       : ${formatCurrency(inv.subtotal)}\n`
    text += `Tax            : ${formatCurrency(inv.tax)}\n`
    text += `Discount       : ${formatCurrency(inv.discount)}\n`
    text += '                                                   \n'
    text += `TOTAL          : ${formatCurrency(inv.total)}\n`
    text += `Paid           : ${formatCurrency(inv.paidAmount)}\n`
    text += `Balance        : ${formatCurrency(Number(inv.total) - Number(inv.paidAmount))}\n`
    if (inv.notes) {
      text += '\n───────────────────────────────────────────────────\n'
      text += `Notes: ${inv.notes}\n`
    }
    text += '\n═══════════════════════════════════════════════════\n'
    text += '        Thank you for choosing our clinic!         \n'
    text += '═══════════════════════════════════════════════════\n'

    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `invoice-${inv.invoiceNumber}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Invoice downloaded')
  }

  // ─── Format Date ──────────────────────────────────────────────────────

  const formatDate = (dateStr: string) => {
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

  // ─── Summary Cards ────────────────────────────────────────────────────

  const summaryCards = [
    {
      title: 'Total Revenue',
      value: formatCurrency(totalRevenue),
      icon: <IndianRupee className="h-5 w-5" />,
      color: 'bg-blue-50 text-blue-600',
      accent: 'border-l-blue-500',
    },
    {
      title: 'Paid',
      value: formatCurrency(paidAmount),
      icon: <TrendingUp className="h-5 w-5" />,
      color: 'bg-green-50 text-green-600',
      accent: 'border-l-green-500',
    },
    {
      title: 'Pending',
      value: formatCurrency(pendingAmount),
      icon: <CreditCard className="h-5 w-5" />,
      color: 'bg-yellow-50 text-yellow-600',
      accent: 'border-l-yellow-500',
    },
    {
      title: 'Overdue',
      value: formatCurrency(overdueAmount),
      icon: <AlertCircle className="h-5 w-5" />,
      color: 'bg-red-50 text-red-600',
      accent: 'border-l-red-500',
    },
  ]

  // ─── Render ───────────────────────────────────────────────────────────

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Billing & Payments</h1>
          <p className="text-gray-500 text-sm mt-1">Manage invoices, payments, and billing records</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => { setLoading(true); fetchInvoices() }}>
            <RefreshCcw className="h-4 w-4 mr-2" />Refresh
          </Button>
          <Button
            onClick={() => {
              setFormData({ ...emptyForm, items: [{ ...emptyLineItem }] })
              setShowAddDialog(true)
            }}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4 mr-2" />Generate Invoice
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => (
          <Card key={card.title} className={`bg-white border-slate-200 border-l-4 ${card.accent}`}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${card.color} flex items-center justify-center shrink-0`}>
                  {card.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-bold text-gray-900 truncate">{card.value}</p>
                  <p className="text-xs text-gray-500">{card.title}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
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
                {tab.label}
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
              placeholder="Search by invoice number or patient name..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Invoices Table */}
      <Card className="bg-white border-slate-200">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <span className="ml-3 text-gray-500">Loading invoices...</span>
            </div>
          ) : invoices.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              <Receipt className="h-16 w-16 mx-auto mb-4 opacity-40" />
              <p className="text-lg font-medium text-gray-500">No invoices found</p>
              <p className="text-sm mt-1">
                {statusFilter !== 'all'
                  ? `No ${statusFilter.replace(/_/g, ' ')} invoices`
                  : 'Try adjusting your search or filters'}
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => {
                  setFormData({ ...emptyForm, items: [{ ...emptyLineItem }] })
                  setShowAddDialog(true)
                }}
              >
                <Plus className="h-4 w-4 mr-2" />Generate First Invoice
              </Button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-200 hover:bg-transparent">
                      <TableHead className="text-slate-500 font-medium">Invoice #</TableHead>
                      <TableHead className="text-slate-500 font-medium">Patient</TableHead>
                      <TableHead className="text-slate-500 font-medium hidden md:table-cell">Date</TableHead>
                      <TableHead className="text-slate-500 font-medium text-right">Total</TableHead>
                      <TableHead className="text-slate-500 font-medium text-right hidden sm:table-cell">Paid</TableHead>
                      <TableHead className="text-slate-500 font-medium">Status</TableHead>
                      <TableHead className="text-slate-500 font-medium text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((inv) => (
                      <TableRow
                        key={inv.id}
                        className={`group hover:bg-gray-50 transition-colors ${inv.status === 'overdue' ? 'border-l-4 border-l-red-500 bg-red-50/30' : ''}`}
                      >
                        {/* Invoice # */}
                        <TableCell>
                          <span className="font-mono text-sm font-semibold text-gray-900">
                            {inv.invoiceNumber}
                          </span>
                        </TableCell>

                        {/* Patient */}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold shrink-0">
                              {inv.patientName.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-gray-900 truncate">{inv.patientName}</p>
                              {inv.patient?.email && (
                                <p className="text-xs text-gray-500 truncate">{inv.patient.email}</p>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        {/* Date */}
                        <TableCell className="hidden md:table-cell text-gray-600 text-sm">
                          {formatDate(inv.createdAt)}
                        </TableCell>

                        {/* Total */}
                        <TableCell className="text-right font-semibold text-gray-900">
                          {formatCurrency(inv.total)}
                        </TableCell>

                        {/* Paid */}
                        <TableCell className="text-right hidden sm:table-cell text-sm">
                          <span className={Number(inv.paidAmount) >= Number(inv.total) ? 'text-green-600 font-medium' : 'text-gray-600'}>
                            {formatCurrency(inv.paidAmount)}
                          </span>
                        </TableCell>

                        {/* Status */}
                        <TableCell>
                          {getStatusBadge(inv.status)}
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-0.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-gray-500 hover:bg-gray-100"
                              onClick={() => openDetail(inv)}
                              title="View Details"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span className="hidden lg:inline ml-1">Details</span>
                            </Button>
                            {inv.status !== 'paid' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-xs text-green-600 hover:bg-green-50"
                                onClick={() => handleMarkAsPaid(inv)}
                                disabled={markingPaid === inv.id}
                                title="Mark as Paid"
                              >
                                {markingPaid === inv.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                <span className="hidden lg:inline ml-1">Paid</span>
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-red-500 hover:bg-red-50"
                              onClick={() => { setDeleteTarget(inv); setShowDeleteDialog(true) }}
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <Separator />
              <div className="flex items-center justify-between p-4">
                <p className="text-sm text-gray-500">
                  Showing {invoices.length} of {total} invoice{total !== 1 ? 's' : ''}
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

      {/* ─── Generate Invoice Dialog ─────────────────────────────────────── */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-blue-600" />
              Generate Invoice
            </DialogTitle>
            <DialogDescription>Create a new invoice for a patient</DialogDescription>
          </DialogHeader>

          <div className="grid gap-5 py-2">
            {/* Patient Info */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">Patient Information</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Patient Name <span className="text-red-500">*</span></Label>
                  <Input
                    value={formData.patientName}
                    onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                    placeholder="Enter patient name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Appointment ID <span className="text-gray-400 font-normal">(optional)</span></Label>
                  <Input
                    value={formData.appointmentId}
                    onChange={(e) => setFormData({ ...formData, appointmentId: e.target.value })}
                    placeholder="Link to appointment"
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Line Items */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Package className="h-4 w-4 text-blue-600" />
                  Line Items
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addLineItem}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />Add Item
                </Button>
              </div>

              <div className="space-y-3">
                {formData.items.map((item, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-[1fr_80px_60px_32px] gap-2 items-end bg-gray-50 p-3 rounded-lg border border-gray-100"
                  >
                    <div className="space-y-1">
                      {index === 0 && <Label className="text-xs text-gray-500">Item Name</Label>}
                      <Input
                        value={item.name}
                        onChange={(e) => updateLineItem(index, 'name', e.target.value)}
                        placeholder="Service or item"
                        className="h-9 text-sm bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                      />
                    </div>
                    <div className="space-y-1">
                      {index === 0 && <Label className="text-xs text-gray-500">Price (₹)</Label>}
                      <Input
                        type="number"
                        value={item.price || ''}
                        onChange={(e) => updateLineItem(index, 'price', parseFloat(e.target.value) || 0)}
                        placeholder="0"
                        className="h-9 text-sm bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                        min="0"
                      />
                    </div>
                    <div className="space-y-1">
                      {index === 0 && <Label className="text-xs text-gray-500">Qty</Label>}
                      <Input
                        type="number"
                        value={item.qty || ''}
                        onChange={(e) => updateLineItem(index, 'qty', parseInt(e.target.value) || 1)}
                        placeholder="1"
                        className="h-9 text-sm bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                        min="1"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-8 text-red-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                      onClick={() => removeLineItem(index)}
                      title="Remove item"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              {/* Calculations */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-2 border">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-medium text-gray-900">{formatCurrency(subtotal)}</span>
                </div>
                <div className="grid grid-cols-[1fr_80px] gap-2 items-center">
                  <Label className="text-sm text-gray-500">Tax %</Label>
                  <Input
                    type="number"
                    value={formData.taxPercent || ''}
                    onChange={(e) => setFormData({ ...formData, taxPercent: parseFloat(e.target.value) || 0 })}
                    placeholder="0"
                    className="h-8 text-sm bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                    min="0"
                    max="100"
                  />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Tax Amount</span>
                  <span className="font-medium text-gray-900">{formatCurrency(taxAmount)}</span>
                </div>
                <div className="grid grid-cols-[1fr_80px] gap-2 items-center">
                  <Label className="text-sm text-gray-500">Discount (₹)</Label>
                  <Input
                    type="number"
                    value={formData.discount || ''}
                    onChange={(e) => setFormData({ ...formData, discount: parseFloat(e.target.value) || 0 })}
                    placeholder="0"
                    className="h-8 text-sm bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                    min="0"
                  />
                </div>
                <Separator />
                <div className="flex justify-between text-base font-bold">
                  <span className="text-gray-900">Total</span>
                  <span className="text-blue-700">{formatCurrency(totalAmount)}</span>
                </div>
              </div>
            </div>

            <Separator />

            {/* Payment & Due */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">Payment Details</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Payment Method</Label>
                  <Select
                    value={formData.paymentMethod}
                    onValueChange={(v) => setFormData({ ...formData, paymentMethod: v })}
                  >
                    <SelectTrigger className="bg-white border-slate-200 text-slate-900">
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border-slate-200">
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="upi">UPI</SelectItem>
                      <SelectItem value="card">Card</SelectItem>
                      <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Due Date</Label>
                  <Input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Additional billing notes..."
                  rows={2}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={saving} className="bg-blue-600 hover:bg-blue-700">
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Generate Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Invoice Detail Dialog ───────────────────────────────────────── */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          {detailLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              <span className="ml-2 text-gray-500">Loading invoice...</span>
            </div>
          ) : selectedInvoice ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-blue-600" />
                  Invoice {selectedInvoice.invoiceNumber}
                </DialogTitle>
                <DialogDescription>
                  {selectedInvoice.patientName} • {formatDate(selectedInvoice.createdAt)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                {/* Status & Payment */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">Status:</span>
                    {getStatusBadge(selectedInvoice.status)}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-blue-600 hover:text-blue-700"
                    onClick={() => downloadInvoice(selectedInvoice)}
                  >
                    <Download className="h-4 w-4 mr-1.5" />Download
                  </Button>
                </div>

                <Separator />

                {/* Patient Info */}
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-700">Patient Information</p>
                  <div className="grid grid-cols-1 gap-1.5 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-500 min-w-[80px]">Name:</span>
                      <span className="font-medium text-gray-900">{selectedInvoice.patientName}</span>
                    </div>
                    {selectedInvoice.patient?.email && (
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 min-w-[80px]">Email:</span>
                        <span className="text-gray-900">{selectedInvoice.patient.email}</span>
                      </div>
                    )}
                    {selectedInvoice.dueDate && (
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 min-w-[80px]">Due Date:</span>
                        <span className="text-gray-900">{selectedInvoice.dueDate}</span>
                      </div>
                    )}
                    {selectedInvoice.paymentMethod && (
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 min-w-[80px]">Payment:</span>
                        <span className="text-gray-900 capitalize">{selectedInvoice.paymentMethod.replace(/_/g, ' ')}</span>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Line Items */}
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-700">Line Items</p>
                  <div className="bg-gray-50 rounded-lg overflow-hidden border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-gray-100 hover:bg-gray-100">
                          <TableHead className="text-xs">#</TableHead>
                          <TableHead className="text-xs">Item</TableHead>
                          <TableHead className="text-xs text-right">Price</TableHead>
                          <TableHead className="text-xs text-right">Qty</TableHead>
                          <TableHead className="text-xs text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parseLineItems(selectedInvoice.items).map((item, i) => (
                          <TableRow key={i} className="text-sm">
                            <TableCell className="text-gray-500">{i + 1}</TableCell>
                            <TableCell className="font-medium text-gray-900">{item.name}</TableCell>
                            <TableCell className="text-right text-gray-600">{formatCurrency(item.price)}</TableCell>
                            <TableCell className="text-right text-gray-600">{item.qty}</TableCell>
                            <TableCell className="text-right font-medium text-gray-900">
                              {formatCurrency(item.price * item.qty)}
                            </TableCell>
                          </TableRow>
                        ))}
                        {parseLineItems(selectedInvoice.items).length === 0 && (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-gray-400 text-sm py-4">
                              No line items
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Totals */}
                <div className="bg-gray-50 rounded-lg p-4 space-y-2 border">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Subtotal</span>
                    <span className="text-gray-900">{formatCurrency(selectedInvoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Tax</span>
                    <span className="text-gray-900">{formatCurrency(selectedInvoice.tax)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Discount</span>
                    <span className="text-gray-900">-{formatCurrency(selectedInvoice.discount)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-base font-bold">
                    <span className="text-gray-900">Total</span>
                    <span className="text-blue-700">{formatCurrency(selectedInvoice.total)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Paid</span>
                    <span className="text-green-600 font-medium">{formatCurrency(selectedInvoice.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Balance</span>
                    <span className={Number(selectedInvoice.total) - Number(selectedInvoice.paidAmount) > 0 ? 'text-red-600 font-semibold' : 'text-green-600 font-medium'}>
                      {formatCurrency(Number(selectedInvoice.total) - Number(selectedInvoice.paidAmount))}
                    </span>
                  </div>
                </div>

                {/* Notes */}
                {selectedInvoice.notes && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-gray-700">Notes</p>
                      <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{selectedInvoice.notes}</p>
                    </div>
                  </>
                )}

                <Separator />

                {/* Update Payment Status */}
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-700">Update Payment Status</p>
                  <div className="flex flex-wrap gap-2">
                    {['pending', 'paid', 'partially_paid', 'overdue'].map((status) => (
                      <Button
                        key={status}
                        variant={selectedInvoice.status === status ? 'default' : 'outline'}
                        size="sm"
                        className={
                          selectedInvoice.status === status
                            ? 'bg-blue-600 hover:bg-blue-700'
                            : 'text-gray-600 hover:text-gray-900'
                        }
                        onClick={() => updatePaymentStatus(selectedInvoice.id, status)}
                      >
                        {status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Metadata */}
                <div className="flex items-center justify-between text-xs text-gray-400 pt-2">
                  <span>Created: {new Date(selectedInvoice.createdAt).toLocaleString()}</span>
                  <span>Updated: {new Date(selectedInvoice.updatedAt).toLocaleString()}</span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <p>Failed to load invoice details</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Delete Confirmation ──────────────────────────────────────────── */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-white border-slate-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <Trash2 className="h-5 w-5 text-red-600" />
              </div>
              Delete Invoice
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete invoice{' '}
              <span className="font-semibold text-gray-900">{deleteTarget?.invoiceNumber}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteTarget(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {deleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  )
}
