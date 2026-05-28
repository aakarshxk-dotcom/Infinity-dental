'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import {
  FileText,
  Edit,
  Loader2,
  Image as ImageIcon,
  Save,
  Sparkles,
  Users,
  Stethoscope,
  Phone,
  Layout,
  Globe,
  Eye,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'

// ─── Types ──────────────────────────────────────────────────────────────────

interface ContentSection {
  id: string
  section: string
  title?: string | null
  subtitle?: string | null
  content?: string | null
  images?: string | null
  isActive: boolean
  updatedAt: string
}

interface ContentFormData {
  title: string
  subtitle: string
  content: string
  images: string
  isActive: boolean
}

const emptyForm: ContentFormData = {
  title: '',
  subtitle: '',
  content: '',
  images: '',
  isActive: true,
}

// ─── Section Config ─────────────────────────────────────────────────────────

const SECTION_CONFIG: Record<string, {
  label: string
  description: string
  icon: React.ReactNode
  color: string
}> = {
  hero: {
    label: 'Hero',
    description: 'Main landing section with headline and call-to-action',
    icon: <Sparkles className="h-5 w-5" />,
    color: 'bg-purple-50 text-purple-600 border-purple-200',
  },
  about: {
    label: 'About',
    description: 'About the clinic and doctor information',
    icon: <Users className="h-5 w-5" />,
    color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  },
  services: {
    label: 'Services',
    description: 'Dental services and treatments showcase',
    icon: <Stethoscope className="h-5 w-5" />,
    color: 'bg-blue-50 text-blue-600 border-blue-200',
  },
  doctor: {
    label: 'Doctor',
    description: 'Doctor profile, credentials and expertise',
    icon: <FileText className="h-5 w-5" />,
    color: 'bg-blue-50 text-blue-600 border-blue-200',
  },
  contact: {
    label: 'Contact',
    description: 'Contact information, location and form',
    icon: <Phone className="h-5 w-5" />,
    color: 'bg-orange-50 text-orange-600 border-orange-200',
  },
}

const getDefaultConfig = (section: string) => ({
  label: section.charAt(0).toUpperCase() + section.slice(1),
  description: 'Website content section',
  icon: <Layout className="h-5 w-5" />,
  color: 'bg-gray-50 text-gray-600 border-gray-200',
})

// ─── Component ──────────────────────────────────────────────────────────────

export default function AdminContent() {
  const [sections, setSections] = useState<ContentSection[]>([])
  const [loading, setLoading] = useState(true)
  const [showDialog, setShowDialog] = useState(false)
  const [editingSection, setEditingSection] = useState<ContentSection | null>(null)
  const [formData, setFormData] = useState<ContentFormData>({ ...emptyForm })
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // ─── Fetch Content ────────────────────────────────────────────────────

  useEffect(() => {
    fetchContent()
  }, [])

  const fetchContent = async () => {
    try {
      const res = await fetch('/api/admin/content')
      if (res.ok) {
        const data = await res.json()
        setSections(data.content || data.data || data.sections || [])
      }
    } catch {
      toast.error('Failed to fetch content sections')
    } finally {
      setLoading(false)
    }
  }

  // ─── Open Edit ────────────────────────────────────────────────────────

  const openEdit = (section: ContentSection) => {
    setEditingSection(section)
    setFormData({
      title: section.title || '',
      subtitle: section.subtitle || '',
      content: section.content || '',
      // Convert JSON array of URLs to one-per-line format
      images: parseImagesToLines(section.images),
      isActive: section.isActive,
    })
    setShowDialog(true)
  }

  // ─── Parse Images ─────────────────────────────────────────────────────

  const parseImagesToLines = (imagesStr: string | null | undefined): string => {
    if (!imagesStr) return ''
    try {
      const parsed = JSON.parse(imagesStr)
      if (Array.isArray(parsed)) return parsed.join('\n')
      return String(parsed)
    } catch {
      return imagesStr
    }
  }

  const formatImagesToJson = (lines: string): string => {
    const urls = lines
      .split('\n')
      .map(url => url.trim())
      .filter(url => url.length > 0)
    if (urls.length === 0) return ''
    return JSON.stringify(urls)
  }

  // ─── Handle Save ──────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!editingSection) return
    setSaving(true)
    try {
      const payload = {
        title: formData.title || null,
        subtitle: formData.subtitle || null,
        content: formData.content || null,
        images: formatImagesToJson(formData.images) || null,
        isActive: formData.isActive,
      }
      const res = await fetch(`/api/admin/content/${editingSection.section}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        toast.success(`${editingSection.section} section updated successfully`)
        setShowDialog(false)
        fetchContent()
      } else {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Failed to update content')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  // ─── Toggle Active ────────────────────────────────────────────────────

  const toggleActive = async (section: ContentSection) => {
    setTogglingId(section.id)
    try {
      const res = await fetch(`/api/admin/content/${section.section}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !section.isActive }),
      })
      if (res.ok) {
        toast.success(section.isActive ? `${section.section} section hidden` : `${section.section} section now visible`)
        fetchContent()
      } else {
        toast.error('Failed to toggle visibility')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setTogglingId(null)
    }
  }

  // ─── Get Image Count ──────────────────────────────────────────────────

  const getImageCount = (imagesStr: string | null | undefined): number => {
    if (!imagesStr) return 0
    try {
      const parsed = JSON.parse(imagesStr)
      return Array.isArray(parsed) ? parsed.length : 0
    } catch {
      return 0
    }
  }

  // ─── Loading State ────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-3 text-gray-500">Loading content sections...</span>
      </div>
    )
  }

  // ─── Render ───────────────────────────────────────────────────────────

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Website Content Management</h1>
          <p className="text-gray-500 text-sm mt-1">Manage and update your website sections and content</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Globe className="h-4 w-4" />
          <span>{sections.filter(s => s.isActive).length} of {sections.length} sections active</span>
        </div>
      </div>

      {/* Preview Hint */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <Eye className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-blue-900">Changes reflect on your live website</p>
          <p className="text-xs text-blue-700 mt-0.5">
            Content updates are applied immediately. Toggle the active switch to show or hide sections on the public site.
          </p>
        </div>
      </div>

      {/* Content Section Cards */}
      {sections.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <FileText className="h-16 w-16 mx-auto mb-4 opacity-40" />
          <p className="text-lg font-medium text-gray-500">No content sections found</p>
          <p className="text-sm mt-1">Content sections will appear after initial setup</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sections.map((section) => {
            const config = SECTION_CONFIG[section.section] || getDefaultConfig(section.section)
            const imageCount = getImageCount(section.images)
            const isToggling = togglingId === section.id

            return (
              <Card
                key={section.id}
                className={`bg-white border-slate-200 hover:shadow-md transition-all duration-200 ${!section.isActive ? 'opacity-60' : ''}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${config.color}`}>
                        {config.icon}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{config.label}</CardTitle>
                        <p className="text-xs text-gray-500 mt-0.5">{config.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isToggling ? (
                        <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                      ) : (
                        <Switch
                          checked={section.isActive}
                          onCheckedChange={() => toggleActive(section)}
                        />
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Title & Subtitle */}
                  {section.title && (
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Title</p>
                      <p className="text-sm font-medium text-gray-900 mt-0.5 truncate">{section.title}</p>
                    </div>
                  )}
                  {section.subtitle && (
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Subtitle</p>
                      <p className="text-xs text-gray-600 line-clamp-2 mt-0.5">{section.subtitle}</p>
                    </div>
                  )}

                  {/* Status & Image Count */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant="outline"
                      className={`text-xs ${section.isActive ? 'text-green-700 border-green-300 bg-green-50' : 'text-gray-500 border-gray-300 bg-gray-50'}`}
                    >
                      {section.isActive ? 'Active' : 'Hidden'}
                    </Badge>
                    {imageCount > 0 && (
                      <Badge variant="outline" className="text-xs text-blue-700 border-blue-300 bg-blue-50">
                        <ImageIcon className="h-3 w-3 mr-1" />
                        {imageCount} image{imageCount !== 1 ? 's' : ''}
                      </Badge>
                    )}
                    <span className="text-[10px] text-gray-400 ml-auto">
                      Updated {new Date(section.updatedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Edit Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-gray-200"
                    onClick={() => openEdit(section)}
                  >
                    <Edit className="h-4 w-4 mr-1.5" /> Edit Section
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* ─── Edit Content Dialog ──────────────────────────────────────────── */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-slate-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-blue-600" />
              Edit {editingSection ? (SECTION_CONFIG[editingSection.section]?.label || editingSection.section) : ''} Section
            </DialogTitle>
            <DialogDescription>
              Update the content for this website section. Changes will reflect on the live site immediately.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-5 py-2">
            {/* Section Name (read-only) */}
            <div className="space-y-2">
              <Label>Section</Label>
              <Input
                value={editingSection?.section || ''}
                readOnly
                className="bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed"
              />
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Section title displayed on the website"
              className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400" />
            </div>

            {/* Subtitle */}
            <div className="space-y-2">
              <Label>Subtitle</Label>
              <Input
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                placeholder="Section subtitle or tagline"
                className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <Separator />

            {/* Content (JSON) */}
            <div className="space-y-2">
              <Label>Content (JSON)</Label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder='{"key": "value", "items": [...]}'
                rows={8}
                className="font-mono text-sm bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
              <p className="text-xs text-gray-400">
                Enter content as JSON for flexible data structure. This powers the dynamic content on the website.
              </p>
            </div>

            {/* Image URLs */}
            <div className="space-y-2">
              <Label>Image URLs</Label>
              <Textarea
                value={formData.images}
                onChange={(e) => setFormData({ ...formData, images: e.target.value })}
                placeholder={'https://example.com/image1.jpg\nhttps://example.com/image2.jpg'}
                rows={4}
                className="font-mono text-sm bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
              <p className="text-xs text-gray-400">
                Enter one image URL per line. These will be stored as a JSON array and displayed in the section gallery.
              </p>
              {formData.images.trim() && (
                <div className="flex items-center gap-1 text-xs text-blue-600">
                  <ImageIcon className="h-3 w-3" />
                  {formData.images.split('\n').filter(u => u.trim()).length} URL(s) detected
                </div>
              )}
            </div>

            <Separator />

            {/* Active Toggle */}
            <div className="flex items-center justify-between bg-gray-50 rounded-lg p-4 border">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${formData.isActive ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                  <Eye className="h-4 w-4" />
                </div>
                <div>
                  <Label className="text-sm font-medium">Visible on website</Label>
                  <p className="text-xs text-gray-500">
                    {formData.isActive ? 'This section is visible to visitors' : 'This section is hidden from visitors'}
                  </p>
                </div>
              </div>
              <Switch
                checked={formData.isActive}
                onCheckedChange={(v) => setFormData({ ...formData, isActive: v })}
              />
            </div>

            {/* Preview Hint */}
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <ExternalLink className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800">
                Changes to this section will be visible on the live website immediately after saving. Make sure to preview your changes before publishing.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700">
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
