'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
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
import { Switch } from '@/components/ui/switch'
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
  BookOpen, Plus, Edit, Trash2, Search, Loader2, Globe, EyeOff, IndianRupee, ImageIcon, Video, FileText,
} from 'lucide-react'
import { toast } from 'sonner'

interface Course {
  id: string
  title: string
  slug: string
  description?: string | null
  price: number
  thumbnail?: string | null
  videoUrl?: string | null
  fileUrl?: string | null
  isPublished: boolean
  createdAt: string
  updatedAt: string
}

const emptyForm = {
  title: '',
  description: '',
  price: 0,
  thumbnail: '',
  videoUrl: '',
  fileUrl: '',
  isPublished: false,
}

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function formatCurrency(price: number): string {
  return '₹' + price.toLocaleString('en-IN')
}

export default function AdminCourses() {
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  const [showDialog, setShowDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchCourses = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.set('search', searchQuery)
      const res = await fetch(`/api/admin/courses?${params}`)
      if (res.ok) {
        const result = await res.json()
        setCourses(result.courses || result.data || [])
      }
    } catch {
      toast.error('Failed to fetch courses')
    } finally {
      setLoading(false)
    }
  }, [searchQuery])

  useEffect(() => {
    fetchCourses()
  }, [fetchCourses])

  const handleSave = async () => {
    if (!formData.title.trim()) {
      toast.error('Title is required')
      return
    }
    setSaving(true)
    try {
      const slug = generateSlug(formData.title)
      const payload = { ...formData, slug, price: Number(formData.price) }
      const url = editingId
        ? `/api/admin/courses/${editingId}`
        : '/api/admin/courses'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        toast.success(editingId ? 'Course updated successfully' : 'Course created successfully')
        setShowDialog(false)
        setFormData(emptyForm)
        setEditingId(null)
        fetchCourses()
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to save course')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const togglePublish = async (course: Course) => {
    try {
      const res = await fetch(`/api/admin/courses/${course.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: !course.isPublished }),
      })
      if (res.ok) {
        toast.success(course.isPublished ? 'Course unpublished' : 'Course published')
        fetchCourses()
      } else {
        toast.error('Failed to update course status')
      }
    } catch {
      toast.error('Network error. Please try again.')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/courses/${deleteTarget.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        toast.success('Course deleted successfully')
        setShowDeleteDialog(false)
        setDeleteTarget(null)
        fetchCourses()
      } else {
        toast.error('Failed to delete course')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  const openEdit = (course: Course) => {
    setEditingId(course.id)
    setFormData({
      title: course.title,
      description: course.description || '',
      price: course.price,
      thumbnail: course.thumbnail || '',
      videoUrl: course.videoUrl || '',
      fileUrl: course.fileUrl || '',
      isPublished: course.isPublished,
    })
    setShowDialog(true)
  }

  const openCreate = () => {
    setEditingId(null)
    setFormData(emptyForm)
    setShowDialog(true)
  }

  const openDelete = (course: Course) => {
    setDeleteTarget(course)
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
          <h1 className="text-2xl font-bold text-slate-900">Course Management</h1>
          <p className="text-slate-500 text-sm mt-1">Create and manage dental courses</p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="h-4 w-4 mr-2" /> Add Course
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Search courses by title..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
        />
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto" />
            <p className="text-slate-500 mt-3 text-sm">Loading courses...</p>
          </div>
        </div>
      ) : courses.length === 0 ? (
        /* Empty State */
        <Card className="border-slate-200">
          <CardContent className="py-16 flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
              <BookOpen className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700">No courses found</h3>
            <p className="text-slate-500 text-sm mt-1">Create your first course to get started</p>
            <Button
              onClick={openCreate}
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white"
              size="sm"
            >
              <Plus className="h-4 w-4 mr-2" /> Add Course
            </Button>
          </CardContent>
        </Card>
      ) : (
        /* Courses Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {courses.map((course) => (
            <Card key={course.id} className="border-slate-200 bg-white hover:shadow-md transition-shadow">
              <CardContent className="p-0">
                {/* Thumbnail */}
                <div className="relative h-40 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-t-xl overflow-hidden">
                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none'
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen className="h-12 w-12 text-blue-400/60" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    {course.isPublished ? (
                      <Badge className="bg-green-100 text-green-700 border-0 text-xs">Published</Badge>
                    ) : (
                      <Badge className="bg-slate-100 text-slate-600 border-0 text-xs">Draft</Badge>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 text-sm leading-tight line-clamp-1">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-400 truncate">/{course.slug}</p>
                  </div>

                  <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
                    <IndianRupee className="h-3.5 w-3.5" />
                    {formatCurrency(course.price)}
                  </div>

                  {course.description && (
                    <p className="text-xs text-slate-500 line-clamp-2">{course.description}</p>
                  )}

                  {/* Media indicators */}
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    {course.thumbnail && <span className="flex items-center gap-1"><ImageIcon className="h-3 w-3" /> Image</span>}
                    {course.videoUrl && <span className="flex items-center gap-1"><Video className="h-3 w-3" /> Video</span>}
                    {course.fileUrl && <span className="flex items-center gap-1"><FileText className="h-3 w-3" /> File</span>}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-1 pt-2 border-t border-slate-100">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEdit(course)}
                      title="Edit"
                    >
                      <Edit className="h-4 w-4 text-blue-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => togglePublish(course)}
                      title={course.isPublished ? 'Unpublish' : 'Publish'}
                    >
                      {course.isPublished ? (
                        <EyeOff className="h-4 w-4 text-slate-500" />
                      ) : (
                        <Globe className="h-4 w-4 text-green-600" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openDelete(course)}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Course Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="text-slate-900">
              {editingId ? 'Edit Course' : 'Add New Course'}
            </DialogTitle>
            <DialogDescription>
              {editingId ? 'Update course details' : 'Create a new dental course'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="course-title" className="text-slate-700">
                Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="course-title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Dental Implant Masterclass"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Slug - auto-generated */}
            <div className="space-y-2">
              <Label htmlFor="course-slug" className="text-slate-700">
                Slug <span className="text-xs text-slate-400 font-normal">(auto-generated)</span>
              </Label>
              <Input
                id="course-slug"
                value={generateSlug(formData.title)}
                readOnly
                className="border-slate-200 bg-slate-50 text-slate-500"
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="course-desc" className="text-slate-700">Description</Label>
              <Textarea
                id="course-desc"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Course description and overview..."
                rows={4}
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 resize-none"
              />
            </div>

            {/* Price */}
            <div className="space-y-2">
              <Label htmlFor="course-price" className="text-slate-700">
                Price (₹) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="course-price"
                type="number"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                placeholder="999"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Thumbnail URL */}
            <div className="space-y-2">
              <Label htmlFor="course-thumbnail" className="text-slate-700">Thumbnail URL</Label>
              <Input
                id="course-thumbnail"
                value={formData.thumbnail}
                onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                placeholder="https://example.com/thumbnail.jpg"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Video URL & File URL */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="course-video" className="text-slate-700">Video URL</Label>
                <Input
                  id="course-video"
                  value={formData.videoUrl}
                  onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                  placeholder="https://youtube.com/..."
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="course-file" className="text-slate-700">File URL</Label>
                <Input
                  id="course-file"
                  value={formData.fileUrl}
                  onChange={(e) => setFormData({ ...formData, fileUrl: e.target.value })}
                  placeholder="https://example.com/course.pdf"
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Published Toggle */}
            <div className="flex items-center gap-3 py-2 border-t border-slate-200 pt-4">
              <Switch
                id="course-published"
                checked={formData.isPublished}
                onCheckedChange={(v) => setFormData({ ...formData, isPublished: v })}
              />
              <Label htmlFor="course-published" className="text-slate-700 cursor-pointer">
                {formData.isPublished ? 'Published' : 'Draft'}
              </Label>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowDialog(false)}
              className="bg-white border-slate-200 text-slate-900"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingId ? 'Save Changes' : 'Create Course'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-white border-slate-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-slate-900">Delete Course</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-800">
                &quot;{deleteTarget?.title}&quot;
              </span>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white border-slate-200 text-slate-900">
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
