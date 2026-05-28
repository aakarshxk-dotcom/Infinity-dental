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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  BookOpen,
  Plus,
  Edit,
  Trash2,
  Search,
  Loader2,
  Globe,
  EyeOff,
  FileText,
} from 'lucide-react'
import { toast } from 'sonner'

interface BlogPost {
  id: string
  title: string
  slug: string
  excerpt?: string | null
  content: string
  coverImage?: string | null
  author?: string | null
  category?: string | null
  tags?: string | null
  isPublished: boolean
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
}

const emptyForm = {
  title: '',
  excerpt: '',
  content: '',
  coverImage: '',
  author: '',
  category: '',
  tags: '',
  isPublished: false,
}

const blogCategories = [
  { value: '', label: 'All Categories' },
  { value: 'dental-health', label: 'Dental Health' },
  { value: 'implants', label: 'Implants' },
  { value: 'cosmetic', label: 'Cosmetic' },
  { value: 'oral-care', label: 'Oral Care' },
  { value: 'tips', label: 'Tips' },
  { value: 'news', label: 'News' },
]

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export default function AdminBlog() {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  const [showDialog, setShowDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchPosts = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.set('search', searchQuery)
      if (categoryFilter) params.set('category', categoryFilter)
      const res = await fetch(`/api/admin/blog?${params}`)
      if (res.ok) {
        const result = await res.json()
        setPosts(result.posts || result.data || [])
      }
    } catch {
      toast.error('Failed to fetch blog posts')
    } finally {
      setLoading(false)
    }
  }, [searchQuery, categoryFilter])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  const handleSave = async () => {
    if (!formData.title.trim()) {
      toast.error('Title is required')
      return
    }
    if (!formData.content.trim()) {
      toast.error('Content is required')
      return
    }
    setSaving(true)
    try {
      const slug = generateSlug(formData.title)
      const payload = { ...formData, slug }
      const url = editingId
        ? `/api/admin/blog/${editingId}`
        : '/api/admin/blog'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        toast.success(editingId ? 'Post updated successfully' : 'Post created successfully')
        setShowDialog(false)
        setFormData(emptyForm)
        setEditingId(null)
        fetchPosts()
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to save post')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const togglePublish = async (post: BlogPost) => {
    try {
      const res = await fetch(`/api/admin/blog/${post.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...post,
          isPublished: !post.isPublished,
          slug: post.slug,
        }),
      })
      if (res.ok) {
        toast.success(post.isPublished ? 'Post unpublished' : 'Post published')
        fetchPosts()
      } else {
        toast.error('Failed to update post status')
      }
    } catch {
      toast.error('Network error. Please try again.')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/blog/${deleteTarget.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        toast.success('Post deleted successfully')
        setShowDeleteDialog(false)
        setDeleteTarget(null)
        fetchPosts()
      } else {
        toast.error('Failed to delete post')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  const openEdit = (post: BlogPost) => {
    setEditingId(post.id)
    setFormData({
      title: post.title,
      excerpt: post.excerpt || '',
      content: post.content,
      coverImage: post.coverImage || '',
      author: post.author || '',
      category: post.category || '',
      tags: post.tags || '',
      isPublished: post.isPublished,
    })
    setShowDialog(true)
  }

  const openCreate = () => {
    setEditingId(null)
    setFormData(emptyForm)
    setShowDialog(true)
  }

  const openDelete = (post: BlogPost) => {
    setDeleteTarget(post)
    setShowDeleteDialog(true)
  }

  const handleTitleChange = (title: string) => {
    setFormData({ ...formData, title })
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
            Blog Management
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Create and manage blog posts and articles
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="h-4 w-4 mr-2" /> New Post
        </Button>
      </div>

      {/* Search and Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search posts by title or author..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-48 bg-white border-slate-200 text-slate-900">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent className="bg-white border-slate-200">
            {blogCategories.map((c) => (
              <SelectItem key={c.value || 'all'} value={c.value || 'all'}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto" />
            <p className="text-slate-500 mt-3 text-sm">Loading blog posts...</p>
          </div>
        </div>
      ) : posts.length === 0 ? (
        /* Empty State */
        <Card className="border-slate-200">
          <CardContent className="py-16 flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
              <BookOpen className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700">
              No blog posts found
            </h3>
            <p className="text-slate-500 text-sm mt-1">
              Create your first blog post to get started
            </p>
            <Button
              onClick={openCreate}
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white"
              size="sm"
            >
              <Plus className="h-4 w-4 mr-2" /> New Post
            </Button>
          </CardContent>
        </Card>
      ) : (
        /* Blog Posts Table */
        <Card className="border-slate-200">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-lg text-slate-900">
                Blog Posts
              </CardTitle>
              <Badge
                variant="secondary"
                className="bg-slate-100 text-slate-600"
              >
                {posts.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-200 hover:bg-transparent">
                    <TableHead className="text-slate-600 font-semibold">
                      Title
                    </TableHead>
                    <TableHead className="text-slate-600 font-semibold hidden md:table-cell">
                      Category
                    </TableHead>
                    <TableHead className="text-slate-600 font-semibold hidden lg:table-cell">
                      Author
                    </TableHead>
                    <TableHead className="text-slate-600 font-semibold">
                      Status
                    </TableHead>
                    <TableHead className="text-slate-600 font-semibold hidden sm:table-cell">
                      Date
                    </TableHead>
                    <TableHead className="text-slate-600 font-semibold text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {posts.map((post) => (
                    <TableRow
                      key={post.id}
                      className="border-slate-100 hover:bg-slate-50"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {post.coverImage && (
                            <div className="w-10 h-10 rounded-md bg-slate-100 overflow-hidden flex-shrink-0 hidden sm:block">
                              <img
                                src={post.coverImage}
                                alt=""
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  ;(e.target as HTMLImageElement).style.display =
                                    'none'
                                }}
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 text-sm truncate max-w-[200px]">
                              {post.title}
                            </p>
                            <p className="text-xs text-slate-400 truncate max-w-[200px]">
                              /{post.slug}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {post.category ? (
                          <Badge
                            variant="secondary"
                            className="bg-blue-50 text-blue-700 capitalize text-xs"
                          >
                            {post.category.replace(/-/g, ' ')}
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <span className="text-sm text-slate-600">
                          {post.author || '—'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {post.isPublished ? (
                          <Badge className="bg-green-100 text-green-700 border-0 text-xs">
                            Published
                          </Badge>
                        ) : (
                          <Badge className="bg-slate-100 text-slate-600 border-0 text-xs">
                            Draft
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <span className="text-sm text-slate-500">
                          {new Date(post.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEdit(post)}
                            title="Edit"
                          >
                            <Edit className="h-4 w-4 text-blue-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => togglePublish(post)}
                            title={post.isPublished ? 'Unpublish' : 'Publish'}
                          >
                            {post.isPublished ? (
                              <EyeOff className="h-4 w-4 text-slate-500" />
                            ) : (
                              <Globe className="h-4 w-4 text-green-600" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openDelete(post)}
                            title="Delete"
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
          </CardContent>
        </Card>
      )}

      {/* Add/Edit Post Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="text-slate-900">
              {editingId ? 'Edit Post' : 'New Blog Post'}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? 'Update your blog post details'
                : 'Write and publish a new blog post'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="blog-title" className="text-slate-700">
                Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="blog-title"
                value={formData.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Enter post title"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Slug - auto-generated */}
            <div className="space-y-2">
              <Label htmlFor="blog-slug" className="text-slate-700">
                Slug{' '}
                <span className="text-xs text-slate-400 font-normal">
                  (auto-generated)
                </span>
              </Label>
              <Input
                id="blog-slug"
                value={generateSlug(formData.title)}
                readOnly
                className="border-slate-200 bg-slate-50 text-slate-500"
              />
            </div>

            {/* Excerpt */}
            <div className="space-y-2">
              <Label htmlFor="blog-excerpt" className="text-slate-700">
                Excerpt
              </Label>
              <Textarea
                id="blog-excerpt"
                value={formData.excerpt}
                onChange={(e) =>
                  setFormData({ ...formData, excerpt: e.target.value })
                }
                placeholder="Brief summary of the post"
                rows={2}
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 resize-none"
              />
            </div>

            {/* Content */}
            <div className="space-y-2">
              <Label htmlFor="blog-content" className="text-slate-700">
                Content <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="blog-content"
                value={formData.content}
                onChange={(e) =>
                  setFormData({ ...formData, content: e.target.value })
                }
                placeholder="Write your blog post content here..."
                rows={10}
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 resize-none"
              />
            </div>

            {/* Cover Image & Author */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="blog-cover" className="text-slate-700">
                  Cover Image URL
                </Label>
                <Input
                  id="blog-cover"
                  value={formData.coverImage}
                  onChange={(e) =>
                    setFormData({ ...formData, coverImage: e.target.value })
                  }
                  placeholder="https://..."
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="blog-author" className="text-slate-700">
                  Author
                </Label>
                <Input
                  id="blog-author"
                  value={formData.author}
                  onChange={(e) =>
                    setFormData({ ...formData, author: e.target.value })
                  }
                  placeholder="Author name"
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label htmlFor="blog-category" className="text-slate-700">
                Category
              </Label>
              <Select
                value={formData.category}
                onValueChange={(v) =>
                  setFormData({ ...formData, category: v })
                }
              >
                <SelectTrigger
                  id="blog-category"
                  className="bg-white border-slate-200 text-slate-900"
                >
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="bg-white border-slate-200">
                  {blogCategories
                    .filter((c) => c.value !== '')
                    .map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label htmlFor="blog-tags" className="text-slate-700">
                Tags{' '}
                <span className="text-xs text-slate-400 font-normal">
                  (comma separated)
                </span>
              </Label>
              <Input
                id="blog-tags"
                value={formData.tags}
                onChange={(e) =>
                  setFormData({ ...formData, tags: e.target.value })
                }
                placeholder="dental, implants, health"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Published Toggle */}
            <div className="flex items-center gap-3 py-2 border-t border-slate-200 pt-4">
              <Switch
                id="blog-published"
                checked={formData.isPublished}
                onCheckedChange={(v) =>
                  setFormData({ ...formData, isPublished: v })
                }
              />
              <Label
                htmlFor="blog-published"
                className="text-slate-700 cursor-pointer"
              >
                {formData.isPublished ? 'Published' : 'Draft'}
              </Label>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowDialog(false)}
              className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingId ? 'Save Changes' : 'Create Post'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
      >
        <AlertDialogContent className="bg-white border-slate-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-slate-900">
              Delete Blog Post
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-800">
                &quot;{deleteTarget?.title}&quot;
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
