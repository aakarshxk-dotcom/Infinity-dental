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
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  Loader2,
  Star,
  FolderOpen,
} from 'lucide-react'
import { toast } from 'sonner'

interface GalleryImage {
  id: string
  title: string
  category: string
  imageUrl: string
  description?: string | null
  isFeatured: boolean
  order: number
}

const emptyForm = {
  title: '',
  category: 'clinic',
  imageUrl: '',
  description: '',
  isFeatured: false,
  order: 0,
}

const categories = [
  { value: 'all', label: 'All' },
  { value: 'clinic', label: 'Clinic' },
  { value: 'treatment', label: 'Treatment' },
  { value: 'smile', label: 'Smile' },
  { value: 'team', label: 'Team' },
  { value: 'event', label: 'Event' },
]

const categoryColors: Record<string, string> = {
  clinic: 'bg-blue-100 text-blue-700',
  treatment: 'bg-emerald-100 text-emerald-700',
  smile: 'bg-amber-100 text-amber-700',
  team: 'bg-purple-100 text-purple-700',
  event: 'bg-rose-100 text-rose-700',
}

export default function AdminGallery() {
  const [images, setImages] = useState<GalleryImage[]>([])
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState('all')

  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchImages = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (categoryFilter && categoryFilter !== 'all') {
        params.set('category', categoryFilter)
      }
      const res = await fetch(`/api/admin/gallery?${params}`)
      if (res.ok) {
        const result = await res.json()
        setImages(result.images || result.data || [])
      }
    } catch {
      toast.error('Failed to fetch gallery images')
    } finally {
      setLoading(false)
    }
  }, [categoryFilter])

  useEffect(() => {
    fetchImages()
  }, [fetchImages])

  const handleAdd = async () => {
    if (!formData.title.trim()) {
      toast.error('Title is required')
      return
    }
    if (!formData.imageUrl.trim()) {
      toast.error('Image URL is required')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/admin/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        toast.success('Image added successfully')
        setShowAddDialog(false)
        setFormData(emptyForm)
        fetchImages()
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to add image')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedImage) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/gallery/${selectedImage.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        toast.success('Image deleted successfully')
        setShowDeleteDialog(false)
        setSelectedImage(null)
        fetchImages()
      } else {
        toast.error('Failed to delete image')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  const openDelete = (img: GalleryImage) => {
    setSelectedImage(img)
    setShowDeleteDialog(true)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Gallery Management
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Manage clinic gallery images and photos
          </p>
        </div>
        <Button
          onClick={() => {
            setFormData(emptyForm)
            setShowAddDialog(true)
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="h-4 w-4 mr-2" /> Add Image
        </Button>
      </div>

      {/* Category Filter Tabs */}
      <Tabs
        value={categoryFilter}
        onValueChange={setCategoryFilter}
        className="w-full"
      >
        <TabsList className="h-10 bg-slate-100 p-1">
          {categories.map((cat) => (
            <TabsTrigger
              key={cat.value}
              value={cat.value}
              className="text-sm data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm"
            >
              {cat.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto" />
            <p className="text-slate-500 mt-3 text-sm">Loading gallery...</p>
          </div>
        </div>
      ) : images.length === 0 ? (
        /* Empty State */
        <Card className="border-slate-200">
          <CardContent className="py-16 flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
              <ImageIcon className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700">
              No images found
            </h3>
            <p className="text-slate-500 text-sm mt-1">
              {categoryFilter !== 'all'
                ? `No images in the "${categories.find(c => c.value === categoryFilter)?.label}" category`
                : 'Add your first gallery image to get started'}
            </p>
            <Button
              onClick={() => {
                setFormData(emptyForm)
                setShowAddDialog(true)
              }}
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white"
              size="sm"
            >
              <Plus className="h-4 w-4 mr-2" /> Add Image
            </Button>
          </CardContent>
        </Card>
      ) : (
        /* Image Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {images.map((img) => (
            <Card
              key={img.id}
              className="group overflow-hidden border-slate-200 hover:shadow-lg hover:border-blue-200 transition-all duration-300"
            >
              {/* Image Thumbnail */}
              <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                <img
                  src={img.imageUrl}
                  alt={img.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                    if (target.parentElement) {
                      target.parentElement.innerHTML =
                        '<div class="flex items-center justify-center w-full h-full bg-slate-100"><svg class="h-12 w-12 text-slate-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.41a2.25 2.25 0 0 1 3.182 0l2.909 2.91m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" /></svg></div>'
                    }
                  }}
                />
                {/* Featured badge */}
                {img.isFeatured && (
                  <div className="absolute top-2 left-2">
                    <Badge className="bg-amber-500 text-white border-0 shadow-sm">
                      <Star className="h-3 w-3 mr-1" /> Featured
                    </Badge>
                  </div>
                )}
                {/* Delete button - always visible on hover on desktop, always visible on mobile */}
                <div className="absolute top-2 right-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
                  <Button
                    variant="destructive"
                    size="icon"
                    className="h-8 w-8 shadow-md"
                    onClick={() => openDelete(img)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Card Content */}
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-sm text-slate-900 truncate">
                      {img.title}
                    </h3>
                    {img.description && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {img.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <Badge
                    variant="secondary"
                    className={`text-xs capitalize ${
                      categoryColors[img.category] || 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <FolderOpen className="h-3 w-3 mr-1" />
                    {img.category}
                  </Badge>
                  <span className="text-xs text-slate-400">
                    Order: {img.order}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Image Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="text-slate-900">Add New Image</DialogTitle>
            <DialogDescription>
              Add a new image to the gallery collection
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="gallery-title" className="text-slate-700">
                Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="gallery-title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Enter image title"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Category & Order */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="gallery-category" className="text-slate-700">
                  Category
                </Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) =>
                    setFormData({ ...formData, category: v })
                  }
                >
                  <SelectTrigger
                    id="gallery-category"
                    className="bg-white border-slate-200 text-slate-900"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-slate-200">
                    {categories
                      .filter((c) => c.value !== 'all')
                      .map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="gallery-order" className="text-slate-700">
                  Order
                </Label>
                <Input
                  id="gallery-order"
                  type="number"
                  min="0"
                  value={formData.order}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      order: parseInt(e.target.value) || 0,
                    })
                  }
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Image URL */}
            <div className="space-y-2">
              <Label htmlFor="gallery-url" className="text-slate-700">
                Image URL <span className="text-red-500">*</span>
              </Label>
              <Input
                id="gallery-url"
                value={formData.imageUrl}
                onChange={(e) =>
                  setFormData({ ...formData, imageUrl: e.target.value })
                }
                placeholder="https://example.com/image.jpg"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Image Preview */}
            {formData.imageUrl && (
              <div className="h-40 rounded-lg bg-slate-100 overflow-hidden border border-slate-200">
                <img
                  src={formData.imageUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                  }}
                />
              </div>
            )}

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="gallery-desc" className="text-slate-700">
                Description
              </Label>
              <Textarea
                id="gallery-desc"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Optional image description"
                rows={3}
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 resize-none"
              />
            </div>

            {/* Is Featured */}
            <div className="flex items-center gap-3 py-1">
              <Checkbox
                id="gallery-featured"
                checked={formData.isFeatured}
                onCheckedChange={(checked) =>
                  setFormData({
                    ...formData,
                    isFeatured: checked === true,
                  })
                }
              />
              <Label
                htmlFor="gallery-featured"
                className="text-slate-700 cursor-pointer"
              >
                Mark as featured image
              </Label>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowAddDialog(false)}
              className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAdd}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Image
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-white border-slate-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-slate-900">
              Delete Image
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-800">
                &quot;{selectedImage?.title}&quot;
              </span>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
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
