'use client'

import { useMounted } from '@/hooks/use-mounted'
import { motion } from 'framer-motion'
import Logo, { LogoIcon } from '@/components/logo'
import {
  MapPin,
  Phone,
  Mail,
  Globe,
  Clock,
  Heart,
  ExternalLink,
} from 'lucide-react'

const quickLinks = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Doctor', href: '#doctor' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Book Appointment', href: '#contact' },
]

const services = [
  'Dental Implants',
  'Basal Implants',
  'Smile Makeover',
  'Root Canal',
  'Cosmetic Dentistry',
  'Teeth Whitening',
]

const contactInfo = [
  {
    icon: MapPin,
    label: 'Address',
    value: '1st Floor, Pankaj Niwas, 382/38, Arya Samaj Mandir Rd, opposite Galaxy Banquet Lawn, S. K. Puram, Patna, Bihar 801503',
    href: 'https://maps.google.com/?q=Infinity+India+Dental+Patna',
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
    href: null,
  },
]

const socialLinks = [
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/dr-abhishek-kumar-dubey-178448166',
    icon: (
      <svg className="size-[18px]" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    href: 'https://youtube.com/@dr.abhishekkumardubey3060?si=kXrZX5mvuffT9i3d',
    icon: (
      <svg className="size-[18px]" fill="currentColor" viewBox="0 0 24 24">
        <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
  {
    name: 'WhatsApp',
    href: 'https://wa.me/919830733831',
    icon: (
      <svg className="size-[18px]" fill="currentColor" viewBox="0 0 24 24">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
      </svg>
    ),
  },
]

const footerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
}

const columnVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: 'easeOut' as const },
  },
}

export default function Footer() {
  const mounted = useMounted()
  const currentYear = mounted ? new Date().getFullYear() : 2025

  const scrollToSection = (href: string) => {
    const id = href.replace('#', '')
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <footer className="relative mt-auto bg-white border-t border-slate-100">
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.08]" />

      <div
        className="absolute top-0 left-0 right-0 h-[1px]"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(59,130,246,0.2), rgba(59,130,246,0.4), rgba(59,130,246,0.2), transparent)',
        }}
      />

      <motion.div
        variants={footerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-50px' }}
        className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-16"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          <motion.div variants={columnVariants} className="sm:col-span-2 lg:col-span-1">
            <Logo
              size="sm"
              variant="full"
              hoverable
              animate={false}
              onClick={() => scrollToSection('#home')}
              className="mb-4"
            />

            <p className="text-slate-400 text-sm leading-relaxed mb-2">
              <span className="text-slate-700 font-medium">
                Dental Surgery &amp; Implant Centre
              </span>
            </p>
            <p className="text-slate-400 text-sm leading-relaxed mb-4">
              World-class dental implant centre in Patna, Bihar. Led by{' '}
              <span className="text-blue-500">Dr. Abhishek Kumar Dubey</span>{' '}
              with 12+ years of experience and 12,000+ successful implants.
              Delivering futuristic dental care with cutting-edge technology.
            </p>

            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
                  className="flex items-center justify-center size-9 rounded-lg border border-slate-200 bg-white text-blue-500 shadow-sm transition-all duration-200 hover:shadow-md hover:border-blue-300 hover:text-blue-600"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </motion.div>

          <motion.div variants={columnVariants}>
            <h3 className="text-slate-800 font-semibold text-sm uppercase tracking-wider mb-4 flex items-center gap-2">
              <div className="w-4 h-[2px] rounded-full bg-gradient-to-r from-blue-400 to-transparent" />
              Quick Links
            </h3>
            <ul className="space-y-2">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <button
                    onClick={() => scrollToSection(link.href)}
                    className="text-slate-400 text-sm hover:text-blue-600 transition-colors duration-200 flex items-center gap-2 group"
                  >
                    <span className="w-1 h-1 rounded-full bg-slate-300 group-hover:bg-blue-500 transition-all duration-200" />
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div variants={columnVariants}>
            <h3 className="text-slate-800 font-semibold text-sm uppercase tracking-wider mb-4 flex items-center gap-2">
              <div className="w-4 h-[2px] rounded-full bg-gradient-to-r from-blue-400 to-transparent" />
              Services
            </h3>
            <ul className="space-y-2">
              {services.map((service) => (
                <li key={service}>
                  <button
                    onClick={() => scrollToSection('#services')}
                    className="text-slate-400 text-sm hover:text-blue-600 transition-colors duration-200 flex items-center gap-2 group"
                  >
                    <span className="w-1 h-1 rounded-full bg-slate-300 group-hover:bg-blue-500 transition-all duration-200" />
                    {service}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div variants={columnVariants}>
            <h3 className="text-slate-800 font-semibold text-sm uppercase tracking-wider mb-4 flex items-center gap-2">
              <div className="w-4 h-[2px] rounded-full bg-gradient-to-r from-blue-400 to-transparent" />
              Contact Info
            </h3>
            <div className="space-y-3">
              {contactInfo.map((item) => {
                const Icon = item.icon
                const content = (
                  <div
                    className="bg-white rounded-lg p-3 flex items-start gap-3 transition-all duration-200 border border-slate-100 shadow-sm hover:shadow-md"
                  >
                    <Icon className="size-4 mt-0.5 shrink-0 text-blue-500" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-0.5">
                        {item.label}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 leading-snug break-words" style={{ overflowWrap: 'anywhere' }}>
                        {item.value}
                      </p>
                    </div>
                    {item.href && (
                      <ExternalLink className="size-3 mt-0.5 shrink-0 text-slate-300" />
                    )}
                  </div>
                )

                if (item.href) {
                  return (
                    <a
                      key={item.label}
                      href={item.href}
                      target={item.href.startsWith('http') ? '_blank' : undefined}
                      rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="block"
                    >
                      {content}
                    </a>
                  )
                }

                return <div key={item.label}>{content}</div>
              })}
            </div>
          </motion.div>
        </div>

        <div className="relative mt-12 mb-6">
          <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            &copy; {currentYear} INFINITY INDIA - Dental Surgery &amp; Implant Centre. All rights reserved.
          </p>
          <p className="flex items-center gap-1">
            Designed with{' '}
            <Heart className="size-3 inline text-blue-500" />{' '}
            for INFINITY INDIA
          </p>
        </div>
      </motion.div>
    </footer>
  )
}
