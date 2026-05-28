'use client'

import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, ImagePlus, X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { useConsultationStore } from '@/lib/consultation-store'
import { consultationFetch } from '@/lib/consultation-api'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

interface PatientRequestFormProps {
  onRequestSubmitted?: () => void
}

export function PatientRequestForm({ onRequestSubmitted }: PatientRequestFormProps) {
  const { consultationUser } = useConsultationStore()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Form fields
  const [name, setName] = useState(consultationUser?.name || '')
  const [age, setAge] = useState(consultationUser?.age?.toString() || '')
  const [phone, setPhone] = useState(consultationUser?.phone || '')
  const [dentalIssue, setDentalIssue] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    const remaining = 3 - images.length
    if (remaining <= 0) return

    const filesToProcess = Array.from(files).slice(0, remaining)

    filesToProcess.forEach((file) => {
      if (file.size > 5 * 1024 * 1024) {
        setError('Image must be less than 5MB')
        return
      }

      const reader = new FileReader()
      reader.onloadend = () => {
        const base64 = reader.result as string
        setImages((prev) => [...prev, base64])
        setImagePreviews((prev) => [...prev, base64])
      }
      reader.readAsDataURL(file)
    })

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
    setImagePreviews((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    if (!name.trim() || !phone.trim() || !dentalIssue.trim()) {
      setError('Please fill in all required fields (Name, Phone, Dental Issue)')
      return
    }

    if (!consultationUser?.id) {
      setError('You must be logged in to submit a request')
      return
    }

    setIsLoading(true)
    try {
      const res = await consultationFetch('/api/consultation/request', {
        method: 'POST',
        body: JSON.stringify({
          userId: consultationUser.id,
          name: name.trim(),
          age: age ? parseInt(age) : undefined,
          phone: phone.trim(),
          dentalIssue: dentalIssue.trim(),
          imageUrls: images.length > 0 ? images : undefined,
        }),
      })
      const data = await res.json()

      if (!data.success) {
        setError(data.error || 'Failed to submit request')
        return
      }

      setSuccess(true)
      // Reset form
      setDentalIssue('')
      setImages([])
      setImagePreviews([])

      // Notify parent
      onRequestSubmitted?.()
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="border-green-500/20">
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
              >
                <CheckCircle2 className="size-16 mx-auto text-green-500 mb-4" />
              </motion.div>
              <h3 className="text-lg font-semibold mb-2">Request Submitted!</h3>
              <p className="text-muted-foreground text-sm mb-6">
                Your consultation request has been submitted. Our dental team will review it shortly.
              </p>
              <Button
                variant="outline"
                onClick={() => setSuccess(false)}
                className="gap-2"
              >
                Submit Another Request
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="size-5 text-primary" />
            Request Consultation
          </CardTitle>
          <CardDescription>
            Describe your dental issue and we&apos;ll connect you with a dentist for a live video consultation
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-center gap-2"
                >
                  <AlertCircle className="size-4 shrink-0" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="req-name">
                  Full Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="req-name"
                  type="text"
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="req-age">Age</Label>
                <Input
                  id="req-age"
                  type="number"
                  placeholder="Your age"
                  min="1"
                  max="120"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-phone">
                Phone Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="req-phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-issue">
                Dental Issue <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="req-issue"
                placeholder="Describe your dental issue in detail. For example: I've been experiencing pain in my lower right molar for the past 3 days..."
                value={dentalIssue}
                onChange={(e) => setDentalIssue(e.target.value)}
                disabled={isLoading}
                rows={4}
                className="resize-none"
              />
            </div>

            {/* Image Upload */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <ImagePlus className="size-4" />
                Attach Images (Optional, max 3)
              </Label>

              <div className="flex flex-wrap gap-3">
                {imagePreviews.map((preview, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="relative group"
                  >
                    <div className="w-20 h-20 rounded-lg border border-border overflow-hidden">
                      <img
                        src={preview}
                        alt={`Upload ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute -top-2 -right-2 size-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                    >
                      <X className="size-3" />
                    </button>
                  </motion.div>
                ))}

                {images.length < 3 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-20 h-20 rounded-lg border-2 border-dashed border-border hover:border-primary/50 flex items-center justify-center transition-colors"
                  >
                    <ImagePlus className="size-6 text-muted-foreground" />
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
              <p className="text-xs text-muted-foreground">
                Upload photos of your dental issue. Max 5MB per image.
              </p>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading} size="lg">
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-2" />
                  Submitting Request...
                </>
              ) : (
                <>
                  <Send className="size-4 mr-2" />
                  Submit Consultation Request
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  )
}
