'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import {
  Stethoscope,
  Plus,
  Edit,
  Trash2,
  Loader2,
  Search,
  RefreshCcw,
  ImagePlus,
  Tag,
  DollarSign,
  Eye,
  EyeOff,
  GripVertical,
} from 'lucide-react'
import { toast } from 'sonner'

// ─── Types ──────────────────────────────────────────────────────────────────

interface Treatment {
  id: string
  name: string
  slug: string
  description: string
  shortDescription: string
  price?: string | null
  icon?: string | null
  features?: string | null
  category: string
  beforeImage?: string | null
  afterImage?: string | null
  isActive: boolean
  order: number
  createdAt: string
  updatedAt: string
}

// ─── Constants ──────────────────────────────────────────────────────────────

const CATEGORY_TABS = [
  { key: 'all', label: 'All' },
  { key: 'general', label: 'General' },
  { key: 'implant', label: 'Implant' },
  { key: 'cosmetic', label: 'Cosmetic' },
  { key: 'orthodontic', label: 'Orthodontic' },
  { key: 'surgery', label: 'Surgery' },
] as const

const CATEGORIES = ['general', 'implant', 'cosmetic', 'orthodontic', 'surgery'] as const

const CATEGORY_BADGE_MAP: Record<string, string> = {
  general: 'bg-blue-100 text-blue-700 border-blue-200',
  implant: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  cosmetic: 'bg-pink-100 text-pink-700 border-pink-200',
  orthodontic: 'bg-purple-100 text-purple-700 border-purple-200',
  surgery: 'bg-red-100 text-red-700 border-red-200',
}

const emptyForm = {
  name: '',
  slug: '',
  shortDescription: '',
  description: '',
  price: '',
  category: 'general',
  icon: '',
  features: '',
  beforeImage: '',
  afterImage: '',
  isActive: true,
  order: '0',
}

// ─── Slug Generator ─────────────────────────────────────────────────────────

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function AdminTreatments() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchDebounce, setSearchDebounce] = useState('')

  // Dialog states
  const [showFormDialog, setShowFormDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [deletingTreatment, setDeletingTreatment] = useState<Treatment | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // ─── Fetch Treatments ──────────────────────────────────────────────────

  const fetchTreatments = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        search: searchDebounce,
        category: categoryFilter === 'all' ? '' : categoryFilter,
      })
      const res = await fetch(`/api/admin/services?${params}`)
      if (res.ok) {
        const data = await res.json()
        setTreatments(data.services || data.data || [])
      } else {
        toast.error('Failed to fetch treatments')
      }
    } catch {
      toast.error('Failed to fetch treatments')
    } finally {
      setLoading(false)
    }
  }, [searchDebounce, categoryFilter])

  useEffect(() => {
    fetchTreatments()
  }, [fetchTreatments])

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounce(searchQuery)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // ─── Auto-Generate Slug ────────────────────────────────────────────────

  useEffect(() => {
    if (formData.name && !editingTreatment) {
      setFormData((prev) => ({ ...prev, slug: generateSlug(prev.name) }))
    }
  }, [formData.name, editingTreatment])

  // ─── Toggle Active ────────────────────────────────────────────────────

  const toggleActive = async (treatment: Treatment) => {
    setTogglingId(treatment.id)
    try {
      const res = await fetch(`/api/admin/services/${treatment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !treatment.isActive }),
      })
      if (res.ok) {
        toast.success(treatment.isActive ? 'Treatment deactivated' : 'Treatment activated')
        fetchTreatments()
      } else {
        toast.error('Failed to update status')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setTogglingId(null)
    }
  }

  // ─── Save Treatment ────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error('Treatment name is required')
      return
    }
    if (!formData.shortDescription.trim()) {
      toast.error('Short description is required')
      return
    }
    if (!formData.description.trim()) {
      toast.error('Full description is required')
      return
    }

    setSaving(true)
    try {
      const slug = editingTreatment
        ? formData.slug || editingTreatment.slug
        : generateSlug(formData.name)

      const payload = {
        name: formData.name.trim(),
        slug,
        shortDescription: formData.shortDescription.trim(),
        description: formData.description.trim(),
        price: formData.price || null,
        category: formData.category,
        icon: formData.icon || null,
        features: formData.features || null,
        beforeImage: formData.beforeImage || null,
        afterImage: formData.afterImage || null,
        isActive: formData.isActive,
        order: formData.order ? parseInt(formData.order) : 0,
      }

      const url = editingTreatment
        ? `/api/admin/services/${editingTreatment.id}`
        : '/api/admin/services'
      const method = editingTreatment ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        toast.success(editingTreatment ? 'Treatment updated successfully' : 'Treatment created successfully')
        setShowFormDialog(false)
        setEditingTreatment(null)
        setFormData(emptyForm)
        fetchTreatments()
      } else {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Failed to save treatment')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // ─── Delete Treatment ──────────────────────────────────────────────────

  const handleDelete = async () => {
    if (!deletingTreatment) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/services/${deletingTreatment.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        toast.success('Treatment deleted successfully')
        setShowDeleteDialog(false)
        setDeletingTreatment(null)
        fetchTreatments()
      } else {
        toast.error('Failed to delete treatment')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  // ─── Dialog Openers ────────────────────────────────────────────────────

  const openAdd = () => {
    setEditingTreatment(null)
    setFormData(emptyForm)
    setShowFormDialog(true)
  }

  const openEdit = (treatment: Treatment) => {
    setEditingTreatment(treatment)
    setFormData({
      name: treatment.name,
      slug: treatment.slug,
      shortDescription: treatment.shortDescription || '',
      description: treatment.description || '',
      price: treatment.price || '',
      category: treatment.category || 'general',
      icon: treatment.icon || '',
      features: treatment.features || '',
      beforeImage: treatment.beforeImage || '',
      afterImage: treatment.afterImage || '',
      isActive: treatment.isActive,
      order: treatment.order?.toString() || '0',
    })
    setShowFormDialog(true)
  }

  const openDelete = (treatment: Treatment) => {
    setDeletingTreatment(treatment)
    setShowDeleteDialog(true)
  }

  // ─── Format Price ──────────────────────────────────────────────────────

  const formatPrice = (price?: string | null) => {
    if (!price) return null
    const num = parseFloat(price)
    if (isNaN(num)) return price
    return `₹${num.toLocaleString('en-IN')}`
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
            Treatment Management
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage dental services and treatment catalog
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLoading(true)
              fetchTreatments()
            }}
          >
            <RefreshCcw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button
            onClick={openAdd}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Treatment
          </Button>
        </div>
      </div>

      {/* ─── Category Filter Tabs ────────────────────────────────────────── */}
      <div className="w-full overflow-x-auto">
        <Tabs
          value={categoryFilter}
          onValueChange={(v) => {
            setCategoryFilter(v)
            setLoading(true)
          }}
        >
          <TabsList className="h-auto flex-wrap gap-1 bg-gray-100 p-1.5">
            {CATEGORY_TABS.map((tab) => (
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
              placeholder="Search treatments by name or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
            />
          </div>
        </CardContent>
      </Card>

      {/* ─── Treatment Cards Grid ────────────────────────────────────────── */}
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
              <p className="text-sm text-gray-500">Loading treatments...</p>
            </div>
          </motion.div>
        ) : treatments.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Card className="bg-white border-slate-200 shadow-sm">
              <CardContent className="py-20 text-center text-gray-400">
                <Stethoscope className="h-16 w-16 mx-auto mb-4 opacity-40" />
                <p className="text-lg font-medium text-gray-500">
                  No treatments found
                </p>
                <p className="text-sm mt-1">
                  {categoryFilter !== 'all' || searchDebounce
                    ? 'Try adjusting your search or category filter'
                    : 'Add your first treatment to get started'}
                </p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={openAdd}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Treatment
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {treatments.map((treatment) => (
              <Card
                key={treatment.id}
                className={`bg-white border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 group ${
                  !treatment.isActive ? 'opacity-60' : ''
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <CardTitle className="text-base font-semibold text-gray-900 truncate">
                        {treatment.name}
                      </CardTitle>
                      <Badge
                        variant="secondary"
                        className={`mt-1.5 capitalize text-xs border ${
                          CATEGORY_BADGE_MAP[treatment.category] ||
                          'bg-gray-100 text-gray-700 border-gray-200'
                        }`}
                      >
                        <Tag className="h-3 w-3 mr-1" />
                        {treatment.category}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {togglingId === treatment.id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                      ) : (
                        <Switch
                          checked={treatment.isActive}
                          onCheckedChange={() => toggleActive(treatment)}
                          className="data-[state=checked]:bg-blue-600"
                        />
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  {/* Short Description */}
                  <p className="text-sm text-gray-500 line-clamp-2 min-h-[2.5rem]">
                    {treatment.shortDescription || treatment.description?.slice(0, 100) || 'No description'}
                  </p>

                  {/* Price */}
                  {treatment.price && (
                    <div className="flex items-center gap-1.5">
                      <DollarSign className="h-4 w-4 text-blue-600 shrink-0" />
                      <span className="text-lg font-bold text-blue-600">
                        {formatPrice(treatment.price)}
                      </span>
                    </div>
                  )}

                  {/* Features Preview */}
                  {treatment.features && (
                    <div className="flex flex-wrap gap-1">
                      {treatment.features
                        .split(',')
                        .slice(0, 3)
                        .map((feature, idx) => (
                          <Badge
                            key={idx}
                            variant="outline"
                            className="text-[10px] text-gray-500 font-normal"
                          >
                            {feature.trim()}
                          </Badge>
                        ))}
                      {treatment.features.split(',').length > 3 && (
                        <Badge
                          variant="outline"
                          className="text-[10px] text-gray-400 font-normal"
                        >
                          +{treatment.features.split(',').length - 3} more
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Order */}
                  {treatment.order > 0 && (
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <GripVertical className="h-3 w-3" />
                      Order: {treatment.order}
                    </div>
                  )}

                  <Separator />

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-8 text-xs"
                      onClick={() => openEdit(treatment)}
                    >
                      <Edit className="h-3.5 w-3.5 mr-1.5" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-8 text-xs"
                      onClick={() => toggleActive(treatment)}
                      disabled={togglingId === treatment.id}
                    >
                      {treatment.isActive ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5 mr-1.5" />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 mr-1.5" />
                          Activate
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
                      onClick={() => openDelete(treatment)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Add/Edit Treatment Dialog ────────────────────────────────────── */}
      <Dialog open={showFormDialog} onOpenChange={setShowFormDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <Stethoscope className="h-5 w-5 text-blue-600" />
              {editingTreatment ? 'Edit Treatment' : 'Add Treatment'}
            </DialogTitle>
            <DialogDescription className="text-slate-500">
              {editingTreatment
                ? 'Update the treatment details below'
                : 'Create a new dental service for your clinic'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {/* Name & Slug */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="t-name">
                  Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="t-name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="e.g. Dental Implant"
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="t-slug">Slug</Label>
                <Input
                  id="t-slug"
                  value={formData.slug}
                  onChange={(e) =>
                    setFormData({ ...formData, slug: e.target.value })
                  }
                  placeholder="auto-generated-from-name"
                  className="text-gray-500 bg-white border-slate-200"
                />
              </div>
            </div>

            {/* Short Description */}
            <div className="space-y-2">
              <Label htmlFor="t-shortDesc">
                Short Description <span className="text-red-500">*</span>
              </Label>
              <Input
                id="t-shortDesc"
                value={formData.shortDescription}
                onChange={(e) =>
                  setFormData({ ...formData, shortDescription: e.target.value })
                }
                placeholder="Brief one-liner about the treatment"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Full Description */}
            <div className="space-y-2">
              <Label htmlFor="t-desc">
                Full Description <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="t-desc"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Detailed description of the treatment, procedure, benefits..."
                rows={4}
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <Separator />

            {/* Price & Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="t-price">Price</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                    ₹
                  </span>
                  <Input
                    id="t-price"
                    type="number"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({ ...formData, price: e.target.value })
                    }
                    placeholder="15000"
                    className="pl-8 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) =>
                    setFormData({ ...formData, category: v })
                  }
                >
                  <SelectTrigger className="bg-white border-slate-200 text-slate-900">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-slate-200">
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c} className="text-slate-900 focus:bg-blue-50">
                        {c.charAt(0).toUpperCase() + c.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Icon Name */}
            <div className="space-y-2">
              <Label htmlFor="t-icon">Icon Name</Label>
              <Input
                id="t-icon"
                value={formData.icon}
                onChange={(e) =>
                  setFormData({ ...formData, icon: e.target.value })
                }
                placeholder="e.g. stethoscope, tooth, smile"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Features */}
            <div className="space-y-2">
              <Label htmlFor="t-features">Features (comma-separated)</Label>
              <Input
                id="t-features"
                value={formData.features}
                onChange={(e) =>
                  setFormData({ ...formData, features: e.target.value })
                }
                placeholder="e.g. Pain-free, Quick recovery, Long-lasting"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <Separator />

            {/* Image URLs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="t-before" className="flex items-center gap-1.5">
                  <ImagePlus className="h-3.5 w-3.5 text-gray-400" />
                  Before Image URL
                </Label>
                <Input
                  id="t-before"
                  value={formData.beforeImage}
                  onChange={(e) =>
                    setFormData({ ...formData, beforeImage: e.target.value })
                  }
                  placeholder="https://..."
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="t-after" className="flex items-center gap-1.5">
                  <ImagePlus className="h-3.5 w-3.5 text-gray-400" />
                  After Image URL
                </Label>
                <Input
                  id="t-after"
                  value={formData.afterImage}
                  onChange={(e) =>
                    setFormData({ ...formData, afterImage: e.target.value })
                  }
                  placeholder="https://..."
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Active & Order */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Switch
                  id="t-active"
                  checked={formData.isActive}
                  onCheckedChange={(v) =>
                    setFormData({ ...formData, isActive: v })
                  }
                  className="data-[state=checked]:bg-blue-600"
                />
                <Label htmlFor="t-active" className="cursor-pointer">
                  {formData.isActive ? 'Active' : 'Inactive'}
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="t-order" className="text-sm text-gray-500 whitespace-nowrap">
                  Order
                </Label>
                <Input
                  id="t-order"
                  type="number"
                  min="0"
                  value={formData.order}
                  onChange={(e) =>
                    setFormData({ ...formData, order: e.target.value })
                  }
                  className="w-20 text-center bg-white border-slate-200 text-slate-900"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowFormDialog(false)
                setEditingTreatment(null)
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
              {editingTreatment ? 'Save Changes' : 'Add Treatment'}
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
              Delete Treatment
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-gray-900">
                {deletingTreatment?.name}
              </span>
              ? This action cannot be undone. The treatment will be permanently
              removed from your catalog.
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
              Delete Treatment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  )
}
