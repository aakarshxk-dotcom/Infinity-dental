'use client'

import { useState, FormEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin,
  Phone,
  Mail,
  Globe,
  Clock,
  Send,
  Download,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Sparkles,
  ExternalLink,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const contactDetails = [
  {
    icon: MapPin,
    label: 'Address',
    value: '1st Floor, Pankaj Niwas, 382/38, Arya Samaj Mandir Rd, opposite Galaxy Banquet Lawn, S. K. Puram, Patna, Bihar 801503',
    href: undefined,
  },
  {
    icon: Phone,
    label: 'Phone',
    value: '+91 98307 33831',
    href: 'tel:+919830733831',
  },
  {
    icon: Mail,
    label: 'Email',
    value: 'info@infinityindiadental.org',
    href: 'mailto:info@infinityindiadental.org',
  },
  {
    icon: Globe,
    label: 'Website',
    value: 'infinityindiadental.org',
    href: 'https://infinityindiadental.org',
  },
  {
    icon: Clock,
    label: 'Hours',
    value: 'Mon-Sat: 9:00 AM - 7:00 PM, Sunday: Closed',
    href: undefined,
  },
]

const socialLinks = [
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/dr-abhishek-kumar-dubey-178448166',
    icon: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com/@dr.abhishekkumardubey3060?si=kXrZX5mvuffT9i3d',
    icon: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
]

const quickActions = [
  {
    label: 'Book Appointment',
    icon: Calendar,
    variant: 'primary' as const,
    href: '#appointment',
  },
  {
    label: 'Emergency: Call Now',
    icon: AlertCircle,
    variant: 'emergency' as const,
    href: 'tel:+919830733831',
  },
  {
    label: 'AI Smile Analysis',
    icon: Sparkles,
    variant: 'secondary' as const,
    href: '#smile-analyzer',
  },
  {
    label: 'Download Brochure',
    icon: Download,
    variant: 'outline' as const,
    href: '#',
  },
]

export default function ContactSection() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitStatus('idle')

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (!response.ok) throw new Error('Failed to send message')

      setSubmitStatus('success')
      setFormData({ name: '', email: '', phone: '', subject: '', message: '' })
      setTimeout(() => setSubmitStatus('idle'), 5000)
    } catch {
      setSubmitStatus('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section id="contact" className="py-24 px-4 relative overflow-hidden bg-white">
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.12]" />
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-gradient-radial-cyan opacity-30" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-gradient-radial-blue opacity-20" />

      <div className="relative z-10 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm px-4 py-2 rounded-full mb-6 border border-blue-200 shadow-sm">
            <Mail className="w-4 h-4 text-blue-500" />
            <span className="text-sm text-blue-600 font-medium">Contact Us</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="gradient-text">Get In Touch</span>
          </h2>
          <p className="text-lg text-slate-400 max-w-xl mx-auto">
            We&apos;re Here to Help You Smile
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8 lg:gap-10">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1], delay: 0.1 }}
          >
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
              <h3 className="text-xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
                <Send className="w-5 h-5 text-blue-500" />
                Send Us a Message
              </h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="contact-name" className="text-sm text-slate-500">
                    Full Name
                  </Label>
                  <Input
                    id="contact-name"
                    placeholder="Your full name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="bg-white border-slate-200 focus:border-blue-400 focus:ring-blue-400/20 placeholder:text-slate-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact-email" className="text-sm text-slate-500">
                    Email Address
                  </Label>
                  <Input
                    id="contact-email"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    className="bg-white border-slate-200 focus:border-blue-400 focus:ring-blue-400/20 placeholder:text-slate-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact-phone" className="text-sm text-slate-500">
                    Phone Number
                  </Label>
                  <Input
                    id="contact-phone"
                    type="tel"
                    placeholder="+91 XXXXX XXXXX"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="bg-white border-slate-200 focus:border-blue-400 focus:ring-blue-400/20 placeholder:text-slate-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm text-slate-500">Subject</Label>
                  <Select
                    value={formData.subject}
                    onValueChange={(value) => setFormData({ ...formData, subject: value })}
                  >
                    <SelectTrigger className="w-full bg-white border-slate-200 focus:border-blue-400 focus:ring-blue-400/20 text-slate-800">
                      <SelectValue placeholder="Select a subject" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border-slate-200">
                      <SelectItem value="general" className="text-slate-700 focus:bg-blue-50 focus:text-blue-600">
                        General Inquiry
                      </SelectItem>
                      <SelectItem value="appointment" className="text-slate-700 focus:bg-blue-50 focus:text-blue-600">
                        Appointment
                      </SelectItem>
                      <SelectItem value="emergency" className="text-slate-700 focus:bg-blue-50 focus:text-blue-600">
                        Emergency
                      </SelectItem>
                      <SelectItem value="feedback" className="text-slate-700 focus:bg-blue-50 focus:text-blue-600">
                        Feedback
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact-message" className="text-sm text-slate-500">
                    Message
                  </Label>
                  <Textarea
                    id="contact-message"
                    placeholder="How can we help you?"
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                    rows={4}
                    className="bg-white border-slate-200 focus:border-blue-400 focus:ring-blue-400/20 placeholder:text-slate-300 resize-none"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-600 shadow-sm transition-all duration-200 hover:shadow-md"
                >
                  <AnimatePresence mode="wait">
                    {isSubmitting ? (
                      <motion.div
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                          className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                        />
                        Sending...
                      </motion.div>
                    ) : submitStatus === 'success' ? (
                      <motion.div
                        key="success"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Message Sent!
                      </motion.div>
                    ) : (
                      <motion.div
                        key="default"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <Send className="w-4 h-4" />
                        Send Message
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Button>

                {submitStatus === 'error' && (
                  <motion.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-xs text-red-500 flex items-center gap-1 mt-2"
                  >
                    <AlertCircle className="w-3 h-3" />
                    Failed to send message. Please try again.
                  </motion.p>
                )}
              </form>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1], delay: 0.2 }}
            className="space-y-4"
          >
            {contactDetails.map((detail, index) => {
              const Icon = detail.icon
              const isClickable = !!detail.href
              const Wrapper = isClickable ? 'a' : 'div'

              return (
                <motion.div
                  key={detail.label}
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.4,
                    delay: 0.3 + index * 0.08,
                    ease: [0.25, 0.4, 0.25, 1],
                  }}
                >
                  <Card className="bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-300 group overflow-hidden">
                    <CardContent className="p-4">
                      <Wrapper
                        {...(isClickable
                          ? {
                              href: detail.href,
                              target: detail.href?.startsWith('http') ? '_blank' : undefined,
                              rel: detail.href?.startsWith('http') ? 'noopener noreferrer' : undefined,
                              className: 'flex items-start gap-3',
                            }
                          : { className: 'flex items-start gap-3' })}
                      >
                        <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0 group-hover:bg-blue-100 transition-colors">
                          <Icon className="w-4.5 h-4.5 text-blue-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-slate-400 mb-0.5 uppercase tracking-wider">
                            {detail.label}
                          </p>
                          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed break-words" style={{ overflowWrap: 'anywhere' }}>
                            {detail.value}
                          </p>
                          {isClickable && (
                            <span className="text-[10px] text-blue-400/60 flex items-center gap-0.5 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {detail.href?.startsWith('tel:') ? 'Call Now' : detail.href?.startsWith('mailto:') ? 'Send Email' : 'Visit'}
                              <ExternalLink className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                      </Wrapper>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.4,
                delay: 0.7,
                ease: [0.25, 0.4, 0.25, 1],
              }}
            >
              <Card className="bg-white rounded-xl border-slate-100 overflow-hidden shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-300 group">
                <CardContent className="p-0">
                  <div className="relative h-40 bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
                    <div
                      className="absolute inset-0 opacity-20"
                      style={{
                        backgroundImage:
                          'linear-gradient(rgba(59, 130, 246, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.06) 1px, transparent 1px)',
                        backgroundSize: '20px 20px',
                      }}
                    />
                    <div className="relative z-10 flex flex-col items-center gap-3">
                      <div className="relative">
                        <MapPin className="w-8 h-8 text-blue-500" />
                        <div className="absolute inset-0 animate-ping opacity-30">
                          <MapPin className="w-8 h-8 text-blue-500" />
                        </div>
                      </div>
                      <p className="text-xs text-slate-400">S. K. Puram, Patna</p>
                    </div>
                    <a
                      href="https://www.google.com/maps/search/INFINITY+INDIA+Dental+Surgery+Implant+Centre+Patna+Bihar"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute bottom-3 right-3 z-10 bg-white/80 backdrop-blur-sm px-3 py-1.5 rounded-lg text-xs text-blue-600 flex items-center gap-1.5 border border-slate-200 shadow-sm transition-all hover:shadow-md"
                    >
                      View on Google Maps
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1], delay: 0.3 }}
            className="space-y-4"
          >
            {quickActions.map((action, index) => {
              const Icon = action.icon

              return (
                <motion.div
                  key={action.label}
                  initial={{ opacity: 0, x: 15 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.4,
                    delay: 0.3 + index * 0.1,
                    ease: [0.25, 0.4, 0.25, 1],
                  }}
                >
                  <a
                    href={action.href}
                    onClick={(e) => {
                      if (action.href.startsWith('#')) {
                        e.preventDefault()
                        const id = action.href.replace('#', '')
                        const el = document.getElementById(id)
                        if (el) el.scrollIntoView({ behavior: 'smooth' })
                      }
                    }}
                    className="block"
                  >
                    <Card className="bg-white rounded-xl border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-300 group overflow-hidden cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                              action.variant === 'emergency'
                                ? 'bg-red-50 border border-red-200 group-hover:bg-red-100'
                                : action.variant === 'primary'
                                  ? 'bg-blue-50 border border-blue-200 group-hover:bg-blue-100'
                                  : action.variant === 'secondary'
                                    ? 'bg-indigo-50 border border-indigo-200 group-hover:bg-indigo-100'
                                    : 'bg-slate-50 border border-slate-200 group-hover:bg-slate-100'
                            }`}
                          >
                            <Icon
                              className={`w-4.5 h-4.5 ${
                                action.variant === 'emergency'
                                  ? 'text-red-400'
                                  : action.variant === 'primary'
                                    ? 'text-blue-500'
                                    : action.variant === 'secondary'
                                      ? 'text-indigo-400'
                                      : 'text-slate-400'
                              }`}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-sm font-medium ${
                                action.variant === 'emergency'
                                  ? 'text-red-500'
                                  : 'text-slate-700'
                              }`}
                            >
                              {action.label}
                            </p>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-500 transition-colors" />
                        </div>
                      </CardContent>
                      <div
                        className={`h-0.5 w-0 group-hover:w-full transition-all duration-500 ${
                          action.variant === 'emergency'
                            ? 'bg-gradient-to-r from-red-400 to-red-300'
                            : action.variant === 'primary'
                              ? 'bg-gradient-to-r from-blue-400 to-indigo-400'
                              : action.variant === 'secondary'
                                ? 'bg-gradient-to-r from-indigo-400 to-blue-400'
                                : 'bg-gradient-to-r from-slate-300 to-slate-200'
                        }`}
                      />
                    </Card>
                  </a>
                </motion.div>
              )
            })}

            <div className="pt-2">
              <div className="h-px w-full bg-gradient-to-r from-transparent via-blue-200 to-transparent" />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: 0.7, ease: [0.25, 0.4, 0.25, 1] }}
            >
              <Card className="bg-white rounded-xl border-slate-100 shadow-sm">
                <CardContent className="p-5">
                  <h4 className="text-sm font-semibold text-slate-800 mb-2">
                    INFINITY INDIA
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Dental Surgery &amp; Implant Centre
                  </p>
                  <p className="text-xs text-blue-500/70 mt-2">
                    Dr. Abhishek Kumar Dubey
                  </p>
                  <p className="text-xs text-slate-300 mt-1">
                    Chief Dental Surgeon &amp; Implantologist
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: 0.8, ease: [0.25, 0.4, 0.25, 1] }}
            >
              <p className="text-xs text-slate-400 mb-3 uppercase tracking-wider">
                Follow Us
              </p>
              <div className="flex items-center gap-3">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-300 group"
                    aria-label={social.label}
                  >
                    <span className="text-slate-400 group-hover:text-blue-500 transition-colors">
                      {social.icon}
                    </span>
                  </a>
                ))}
                <a
                  href="https://wa.me/919830733831"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-sm hover:shadow-md hover:border-emerald-200 transition-all duration-300 group"
                  aria-label="WhatsApp"
                >
                  <Phone className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
