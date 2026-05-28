'use client'

import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { useMounted } from '@/hooks/use-mounted'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import { format, isBefore, isSunday, isSaturday, addDays } from 'date-fns'
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  Mail,
  Phone,
  FileText,
  AlertCircle,
  CheckCircle2,
  Download,
  Phone as PhoneIcon,
  ChevronRight,
  ChevronLeft,
  Sparkles,
} from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { DateRange } from 'react-day-picker'

const Calendar = dynamic(
  () => import('@/components/ui/calendar').then((mod) => mod.Calendar),
  { ssr: false }
)

const SERVICES = [
  'Dental Implants',
  'Basal Implants',
  'Full Mouth Rehabilitation',
  'Smile Makeover',
  'Root Canal Treatment',
  'Cosmetic Dentistry',
  'Teeth Whitening',
  'Digital Smile Designing',
  'Guided Implant Surgery',
]

const TIME_SLOTS = [
  '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM',
]

interface FormData {
  name: string
  email: string
  phone: string
  age: string
  service: string
  notes: string
}

interface FormErrors {
  name?: string
  email?: string
  phone?: string
  age?: string
  service?: string
}

function ConfirmationParticles() {
  const mounted = useMounted()
  const particles = useMemo(() =>
    Array.from({ length: 24 }, (_, i) => ({
      id: i,
      angle: (360 / 24) * i,
      distance: 40 + ((i * 7 + 13) % 50),
      size: 3 + ((i * 3 + 5) % 4),
      delay: i * 0.0125,
    })),
    []
  )
  if (!mounted) return null
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute size-0"
          initial={{ opacity: 1, scale: 0 }}
          animate={{
            opacity: [1, 0.6, 0],
            scale: [0, 1, 0.5],
            x: [0, Math.cos((p.angle * Math.PI) / 180) * p.distance],
            y: [0, Math.sin((p.angle * Math.PI) / 180) * p.distance],
          }}
          transition={{ duration: 0.8, delay: p.delay, ease: 'easeOut' }}
        >
          <div className="rounded-full bg-blue-400" style={{ width: p.size, height: p.size }} />
        </motion.div>
      ))}
    </div>
  )
}

function StepIndicator({ step }: { step: 1 | 2 }) {
  return (
    <div className="flex items-center justify-center gap-3 mb-8">
      {[1, 2].map((s) => (
        <div key={s} className="flex items-center gap-3">
          <motion.div
            className="flex items-center gap-2"
            animate={{ opacity: step >= s ? 1 : 0.4 }}
            transition={{ duration: 0.3 }}
          >
            <div
              className={`flex size-9 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 ${
                step > s
                  ? 'bg-blue-500 text-white shadow-md'
                  : step === s
                    ? 'bg-blue-50 text-blue-600 border border-blue-200 shadow-sm'
                    : 'bg-slate-50 text-slate-400 border border-slate-200'
              }`}
            >
              {step > s ? (
                <CheckCircle2 className="size-4" />
              ) : (
                s
              )}
            </div>
            <span
              className={`text-sm font-medium transition-colors duration-300 ${
                step >= s ? 'text-slate-800' : 'text-slate-400'
              }`}
            >
              {s === 1 ? 'Select Date & Time' : 'Patient Details'}
            </span>
          </motion.div>
          {s === 1 && (
            <div
              className={`h-px w-10 transition-colors duration-300 ${
                step > 1 ? 'bg-blue-400' : 'bg-slate-200'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  )
}

export default function AppointmentSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const isInView = useInView(sectionRef, { once: true, margin: '-80px' })

  const [currentStep, setCurrentStep] = useState<1 | 2>(1)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [formData, setFormData] = useState<FormData>({
    name: '', email: '', phone: '', age: '', service: '', notes: '',
  })
  const [formErrors, setFormErrors] = useState<FormErrors>({})
  const mounted = useMounted()

  const isDateDisabled = useCallback((date: Date) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return isBefore(date, today) || isSunday(date)
  }, [])

  const getAvailableTimeSlots = useCallback((date: Date | undefined) => {
    if (!date) return TIME_SLOTS
    if (isSaturday(date)) {
      return TIME_SLOTS.filter((slot) => {
        const hour = parseInt(slot)
        return hour >= 9 && hour < 14
      })
    }
    return TIME_SLOTS
  }, [])

  const availableSlots = getAvailableTimeSlots(selectedDate)

  const [calendarDates, setCalendarDates] = useState<{ fromDate: Date; toDate: Date } | null>(null)

  useEffect(() => {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    setCalendarDates({ fromDate: now, toDate: addDays(now, 60) })
  }, [])

  const validateForm = (): boolean => {
    const errors: FormErrors = {}
    if (!formData.name.trim()) errors.name = 'Name is required'
    if (!formData.email.trim()) {
      errors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Enter a valid email address'
    }
    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required'
    } else if (!/^[+]?[\d\s-]{10,15}$/.test(formData.phone.replace(/\s/g, ''))) {
      errors.phone = 'Enter a valid phone number'
    }
    if (formData.age && (parseInt(formData.age) < 1 || parseInt(formData.age) > 120)) {
      errors.age = 'Enter a valid age'
    }
    if (!formData.service) errors.service = 'Please select a service'
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateForm()) return
    setIsSubmitting(true)
    try {
      await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: formData.name,
          patientEmail: formData.email,
          patientPhone: formData.phone,
          patientAge: formData.age ? parseInt(formData.age) : null,
          service: formData.service,
          date: selectedDate ? format(selectedDate, 'yyyy-MM-dd') : '',
          timeSlot: selectedTime,
          notes: formData.notes,
        }),
      })
    } catch { /* ignore */ }
    setIsSubmitting(false)
    setIsSubmitted(true)
  }

  const handleDownload = () => {
    const text = [
      '═══════════════════════════════════════════════',
      '  INFINITY INDIA — Appointment Confirmation',
      '═══════════════════════════════════════════════',
      '',
      `  Patient:   ${formData.name}`,
      `  Email:     ${formData.email}`,
      `  Phone:     ${formData.phone}`,
      formData.age ? `  Age:       ${formData.age}` : '',
      `  Service:   ${formData.service}`,
      `  Date:      ${selectedDate ? format(selectedDate, 'EEEE, MMMM d, yyyy') : 'N/A'}`,
      `  Time:      ${selectedTime || 'N/A'}`,
      formData.notes ? `  Notes:     ${formData.notes}` : '',
      '',
      '  Status:    CONFIRMED',
      '',
      '  📍 INFINITY INDIA — Dental Surgery & Implant Centre',
      '  📞 +91 98307 33831',
      '',
      '═══════════════════════════════════════════════',
    ].filter(Boolean).join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `appointment-confirmation-${selectedDate ? format(selectedDate, 'yyyy-MM-dd') : 'date'}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleReset = () => {
    setCurrentStep(1)
    setSelectedDate(undefined)
    setSelectedTime(null)
    setFormData({ name: '', email: '', phone: '', age: '', service: '', notes: '' })
    setFormErrors({})
    setIsSubmitted(false)
  }

  const stepVariants = {
    enter: (direction: number) => ({ x: direction > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (direction: number) => ({ x: direction < 0 ? 60 : -60, opacity: 0 }),
  }

  const [, setDirection] = useState(0)

  const goToStep = (step: 1 | 2) => {
    setDirection(step > currentStep ? 1 : -1)
    setCurrentStep(step)
  }

  return (
    <section id="appointment" ref={sectionRef} className="relative py-24 px-4 overflow-hidden bg-slate-50/50">
      <div className="pointer-events-none absolute inset-0 bg-gradient-radial-cyan opacity-40" />
      <div className="pointer-events-none absolute left-0 bottom-0 h-[500px] w-[500px] bg-gradient-radial-blue opacity-20" />
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-20" />

      <div className="relative z-10 mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
          className="mb-12 text-center"
        >
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={isInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-blue-600"
          >
            <CalendarIcon className="size-3.5" />
            Schedule a Visit
          </motion.span>

          <h2 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
            <span className="gradient-text">Book Your Appointment</span>
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-500 sm:text-lg">
            Schedule Your Visit with India&apos;s Top Implantologist
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.25, 0.4, 0.25, 1] }}
            className="lg:col-span-2"
          >
            <Card className="overflow-hidden rounded-2xl bg-white/80 backdrop-blur-sm border border-slate-200/60 shadow-sm">
              <CardContent className="p-6 sm:p-8">
                <StepIndicator step={currentStep} />

                <AnimatePresence mode="wait" custom={currentStep}>
                  {!isSubmitted ? (
                    currentStep === 1 ? (
                      <motion.div
                        key="step1"
                        custom={1}
                        variants={stepVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.35, ease: [0.25, 0.4, 0.25, 1] }}
                      >
                        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                          <div>
                            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
                              <CalendarIcon className="size-5 text-blue-500" />
                              Select Date
                            </h3>
                            <div className="rounded-xl p-3 bg-white border border-slate-200 shadow-sm">
                              {mounted && calendarDates ? (
                                <Calendar
                                  mode="single"
                                  selected={selectedDate}
                                  onSelect={(date: Date | undefined) => {
                                    setSelectedDate(date)
                                    setSelectedTime(null)
                                  }}
                                  disabled={isDateDisabled}
                                  fromDate={calendarDates.fromDate}
                                  toDate={calendarDates.toDate}
                                  className="rounded-lg"
                                  classNames={{
                                    day_selected: 'bg-blue-500 text-white rounded-md shadow-md',
                                    day_today: 'bg-blue-50 text-blue-600 rounded-md font-bold',
                                  }}
                                />
                              ) : (
                                <div className="flex items-center justify-center h-[296px]">
                                  <div className="w-6 h-6 rounded-full border-2 border-blue-300 border-t-blue-500 animate-spin" />
                                </div>
                              )}
                            </div>

                            <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                              <span className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-emerald-400 shadow-sm" />
                                Available
                              </span>
                              <span className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-slate-300" />
                                Unavailable
                              </span>
                            </div>
                          </div>

                          <div>
                            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
                              <Clock className="size-5 text-blue-500" />
                              Select Time
                            </h3>

                            {selectedDate ? (
                              <div className="space-y-3">
                                <p className="text-sm text-slate-500">
                                  Available slots for{' '}
                                  <span className="font-medium text-blue-600">
                                    {format(selectedDate, 'EEEE, MMM d')}
                                  </span>
                                  {isSaturday(selectedDate) && (
                                    <span className="ml-1 text-amber-600">(Half day — till 2 PM)</span>
                                  )}
                                </p>

                                <div className="grid grid-cols-3 gap-2">
                                  {availableSlots.map((slot) => {
                                    const isSelected = selectedTime === slot
                                    return (
                                      <motion.button
                                        key={slot}
                                        type="button"
                                        onClick={() => setSelectedTime(slot)}
                                        className={`relative flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                                          isSelected
                                            ? 'border-blue-200 bg-blue-50 text-blue-600 shadow-sm'
                                            : 'border-slate-200 bg-white text-slate-500 hover:border-blue-200 hover:bg-blue-50/50 hover:text-slate-700'
                                        }`}
                                        whileHover={{ scale: 1.04 }}
                                        whileTap={{ scale: 0.97 }}
                                      >
                                        {isSelected && (
                                          <span className="absolute left-2 size-1.5 rounded-full bg-blue-500" />
                                        )}
                                        <span className={isSelected ? 'ml-2' : ''}>{slot}</span>
                                      </motion.button>
                                    )
                                  })}
                                </div>

                                <motion.div
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: 0.15 }}
                                  className="pt-4"
                                >
                                  <Button
                                    onClick={() => selectedTime && goToStep(2)}
                                    disabled={!selectedTime}
                                    className="w-full gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 py-5 text-base font-semibold text-white shadow-lg shadow-blue-500/20 transition-all hover:from-blue-600 hover:to-indigo-600 hover:shadow-xl hover:shadow-blue-500/30 disabled:opacity-40 disabled:cursor-not-allowed"
                                  >
                                    Continue to Details
                                    <ChevronRight className="size-4" />
                                  </Button>
                                </motion.div>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/50 py-12 text-center">
                                <CalendarIcon className="mb-3 size-10 text-slate-300" />
                                <p className="text-sm text-slate-400">Please select a date first</p>
                                <p className="mt-1 text-xs text-slate-400">Available slots will appear here</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="step2"
                        custom={2}
                        variants={stepVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.35, ease: [0.25, 0.4, 0.25, 1] }}
                      >
                        <div className="space-y-6">
                          <div className="flex flex-wrap items-center gap-4 rounded-xl bg-blue-50/50 border border-blue-200 p-4">
                            <div className="flex items-center gap-2 text-sm">
                              <CalendarIcon className="size-4 text-blue-500" />
                              <span className="text-slate-500">Date:</span>
                              <span className="font-medium text-blue-600">
                                {selectedDate ? format(selectedDate, 'EEEE, MMM d, yyyy') : ''}
                              </span>
                            </div>
                            <div className="h-4 w-px bg-slate-200" />
                            <div className="flex items-center gap-2 text-sm">
                              <Clock className="size-4 text-blue-500" />
                              <span className="text-slate-500">Time:</span>
                              <span className="font-medium text-blue-600">{selectedTime}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => goToStep(1)}
                              className="ml-auto text-xs font-medium text-blue-500/70 transition-colors hover:text-blue-600"
                            >
                              Change
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <motion.div className="space-y-2" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                              <Label htmlFor="name" className="flex items-center gap-1.5 text-slate-500">
                                <User className="size-3.5 text-blue-400/70" />
                                Full Name <span className="text-red-400">*</span>
                              </Label>
                              <Input id="name" placeholder="Enter your full name" value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="bg-white border-slate-200 focus-visible:border-blue-500 focus-visible:ring-blue-500/20"
                                aria-invalid={!!formErrors.name} />
                              {formErrors.name && (
                                <p className="flex items-center gap-1 text-xs text-red-500"><AlertCircle className="size-3" />{formErrors.name}</p>
                              )}
                            </motion.div>

                            <motion.div className="space-y-2" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                              <Label htmlFor="email" className="flex items-center gap-1.5 text-slate-500">
                                <Mail className="size-3.5 text-blue-400/70" />
                                Email Address <span className="text-red-400">*</span>
                              </Label>
                              <Input id="email" type="email" placeholder="you@example.com" value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                className="bg-white border-slate-200 focus-visible:border-blue-500 focus-visible:ring-blue-500/20"
                                aria-invalid={!!formErrors.email} />
                              {formErrors.email && (
                                <p className="flex items-center gap-1 text-xs text-red-500"><AlertCircle className="size-3" />{formErrors.email}</p>
                              )}
                            </motion.div>

                            <motion.div className="space-y-2" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                              <Label htmlFor="phone" className="flex items-center gap-1.5 text-slate-500">
                                <Phone className="size-3.5 text-blue-400/70" />
                                Phone Number <span className="text-red-400">*</span>
                              </Label>
                              <Input id="phone" type="tel" placeholder="+91 98765 43210" value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                className="bg-white border-slate-200 focus-visible:border-blue-500 focus-visible:ring-blue-500/20"
                                aria-invalid={!!formErrors.phone} />
                              {formErrors.phone && (
                                <p className="flex items-center gap-1 text-xs text-red-500"><AlertCircle className="size-3" />{formErrors.phone}</p>
                              )}
                            </motion.div>

                            <motion.div className="space-y-2" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                              <Label htmlFor="age" className="flex items-center gap-1.5 text-slate-500">
                                <User className="size-3.5 text-blue-400/70" />
                                Age
                              </Label>
                              <Input id="age" type="number" placeholder="Your age" min={1} max={120} value={formData.age}
                                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                                className="bg-white border-slate-200 focus-visible:border-blue-500 focus-visible:ring-blue-500/20"
                                aria-invalid={!!formErrors.age} />
                              {formErrors.age && (
                                <p className="flex items-center gap-1 text-xs text-red-500"><AlertCircle className="size-3" />{formErrors.age}</p>
                              )}
                            </motion.div>

                            <motion.div className="space-y-2 sm:col-span-2" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                              <Label className="flex items-center gap-1.5 text-slate-500">
                                <FileText className="size-3.5 text-blue-400/70" />
                                Service <span className="text-red-400">*</span>
                              </Label>
                              <Select value={formData.service} onValueChange={(val) => setFormData({ ...formData, service: val })}>
                                <SelectTrigger className="w-full bg-white border-slate-200 focus:ring-blue-500/20">
                                  <SelectValue placeholder="Select a service" />
                                </SelectTrigger>
                                <SelectContent className="bg-white border-slate-200">
                                  {SERVICES.map((service) => (
                                    <SelectItem key={service} value={service} className="focus:bg-blue-50 focus:text-blue-600">
                                      {service}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {formErrors.service && (
                                <p className="flex items-center gap-1 text-xs text-red-500"><AlertCircle className="size-3" />{formErrors.service}</p>
                              )}
                            </motion.div>

                            <motion.div className="space-y-2 sm:col-span-2" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                              <Label htmlFor="notes" className="flex items-center gap-1.5 text-slate-500">
                                <FileText className="size-3.5 text-blue-400/70" />
                                Additional Notes
                              </Label>
                              <Textarea id="notes" placeholder="Any specific concerns, medical history, or questions..." value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                className="min-h-[80px] bg-white border-slate-200 focus-visible:border-blue-500 focus-visible:ring-blue-500/20" />
                            </motion.div>
                          </div>

                          <div className="flex items-center gap-4 pt-2">
                            <Button variant="outline" onClick={() => goToStep(1)}
                              className="gap-2 border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700">
                              <ChevronLeft className="size-4" />
                              Back
                            </Button>
                            <Button onClick={handleSubmit} disabled={isSubmitting}
                              className="flex-1 gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 py-5 text-base font-semibold text-white shadow-lg shadow-blue-500/20 transition-all hover:from-blue-600 hover:to-indigo-600 hover:shadow-xl hover:shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed">
                              {isSubmitting ? (
                                <motion.div className="size-5 rounded-full border-2 border-white/30 border-t-white" animate={{ rotate: 360 }}
                                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
                              ) : (
                                <><CheckCircle2 className="size-4" />Confirm Appointment</>
                              )}
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )
                  ) : (
                    <motion.div
                      key="confirmation"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, ease: [0.25, 0.4, 0.25, 1] }}
                      className="py-6"
                    >
                      <div className="relative mx-auto mb-8 flex size-24 items-center justify-center">
                        <ConfirmationParticles />
                        <motion.div
                          className="relative z-10 flex size-20 items-center justify-center rounded-full bg-blue-50 border-2 border-blue-200 shadow-lg"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
                        >
                          <motion.div
                            initial={{ scale: 0, rotate: -90 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ delay: 0.4, type: 'spring', stiffness: 300, damping: 15 }}
                          >
                            <CheckCircle2 className="size-10 text-blue-500" />
                          </motion.div>
                        </motion.div>
                      </div>

                      <motion.h3
                        className="mb-2 text-center text-2xl font-bold gradient-text"
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                        Appointment Confirmed!
                      </motion.h3>

                      <motion.p
                        className="mb-8 text-center text-sm text-slate-500"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
                        We&apos;ve received your booking. A confirmation will be sent to{' '}
                        <span className="text-blue-600">{formData.email}</span>
                      </motion.p>

                      <motion.div
                        className="mx-auto max-w-lg rounded-xl bg-white/80 backdrop-blur-sm border border-blue-200 p-6 shadow-sm"
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
                        <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-blue-500/80">
                          <Sparkles className="size-4" />
                          Appointment Summary
                        </h4>
                        <div className="space-y-3">
                          {[
                            { label: 'Patient', value: formData.name },
                            { label: 'Date', value: selectedDate ? format(selectedDate, 'EEEE, MMMM d, yyyy') : 'N/A' },
                            { label: 'Time', value: selectedTime || 'N/A' },
                            { label: 'Service', value: formData.service },
                            { label: 'Phone', value: formData.phone },
                            ...(formData.notes ? [{ label: 'Notes', value: formData.notes }] : []),
                          ].map((item) => (
                            <div key={item.label} className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2 last:border-0">
                              <span className="text-sm text-slate-500">{item.label}</span>
                              <span className="text-sm font-medium text-slate-800 text-right">{item.value}</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2">
                          <span className="size-2 rounded-full bg-emerald-400 shadow-sm" />
                          <span className="text-sm font-medium text-emerald-600">Status: Confirmed</span>
                        </div>
                      </motion.div>

                      <motion.div
                        className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>
                        <Button onClick={handleDownload} variant="outline"
                          className="gap-2 border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100 hover:shadow-sm">
                          <Download className="size-4" />
                          Download Confirmation
                        </Button>
                        <Button onClick={handleReset} variant="outline"
                          className="gap-2 border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700">
                          Book Another Appointment
                        </Button>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.35, ease: [0.25, 0.4, 0.25, 1] }}
            className="flex flex-col gap-6"
          >
            <Card className="overflow-hidden rounded-2xl border-red-200 bg-white/80 backdrop-blur-sm shadow-sm relative">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-red-400 to-transparent" />
              <CardContent className="p-6">
                <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-red-50 border border-red-200">
                  <AlertCircle className="size-7 text-red-500" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">Emergency Dental Care</h3>
                <p className="text-sm text-slate-500 mb-5 leading-relaxed">
                  Experiencing severe tooth pain, swelling, or a dental emergency?
                  Don&apos;t wait — get immediate care from our expert team.
                </p>
                <div className="mb-5 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-3 py-1 text-xs font-semibold text-red-600">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
                      <span className="relative inline-flex size-2 rounded-full bg-red-500" />
                    </span>
                    Available 24/7
                  </span>
                </div>
                <div className="rounded-xl bg-red-50/50 border border-red-200 p-4 mb-5">
                  <p className="mb-1 text-xs text-slate-400 uppercase tracking-wider">Emergency Hotline</p>
                  <a href="tel:+919830733831" className="text-2xl font-bold text-red-600 hover:text-red-500 transition-colors">
                    +91 98307 33831
                  </a>
                </div>
                <a href="tel:+919830733831" className="block">
                  <Button className="w-full gap-2 rounded-xl bg-gradient-to-r from-red-500 to-red-400 py-5 text-base font-semibold text-white shadow-lg shadow-red-500/20 transition-all hover:from-red-600 hover:to-red-500 hover:shadow-xl hover:shadow-red-500/30">
                    <PhoneIcon className="size-4" />
                    Call Now
                  </Button>
                </a>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-2xl bg-white/80 backdrop-blur-sm border border-slate-200/60 shadow-sm">
              <CardContent className="p-6">
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Clock className="size-4 text-blue-500" />
                  Clinic Hours
                </h4>
                <div className="space-y-2 text-sm">
                  {[
                    { day: 'Monday – Friday', time: '9:00 AM – 7:00 PM' },
                    { day: 'Saturday', time: '9:00 AM – 2:00 PM' },
                    { day: 'Sunday', time: 'Closed' },
                  ].map((item) => (
                    <div key={item.day} className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">{item.day}</span>
                      <span className={`font-medium ${item.time === 'Closed' ? 'text-red-500' : 'text-blue-600'}`}>
                        {item.time}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-2xl bg-white/80 backdrop-blur-sm border border-slate-200/60 shadow-sm">
              <CardContent className="p-6">
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Sparkles className="size-4 text-blue-500" />
                  Booking Tips
                </h4>
                <ul className="space-y-2 text-sm text-slate-500">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-blue-400/70" />
                    Book at least 2 days in advance
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-blue-400/70" />
                    Arrive 10 minutes before your slot
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-blue-400/70" />
                    Carry previous dental records
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-blue-400/70" />
                    Free consultation on first visit
                  </li>
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
