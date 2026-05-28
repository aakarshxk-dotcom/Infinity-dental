'use client'

import { useState, useRef } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import {
  Drill,
  Bone,
  Smile,
  Sparkles,
  Shield,
  Palette,
  Sun,
  Monitor,
  Crosshair,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  IndianRupee,
} from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface ServiceData {
  id: number
  name: string
  icon: React.ElementType
  description: string
  price: string
  features: string[]
}

const SERVICES: ServiceData[] = [
  {
    id: 1,
    name: 'Dental Implants',
    icon: Drill,
    description: 'Permanent tooth replacement with titanium implants',
    price: '₹25,000+',
    features: ['Titanium Implant', 'Natural Look', 'Lifetime Warranty', 'Pain-Free', 'Single Day Procedure'],
  },
  {
    id: 2,
    name: 'Basal Implants',
    icon: Bone,
    description: 'Advanced implant technique for weak jawbone',
    price: '₹30,000+',
    features: ['No Bone Graft', 'Immediate Loading', 'Single Visit', 'Minimal Surgery', 'High Success Rate'],
  },
  {
    id: 3,
    name: 'Full Mouth Rehabilitation',
    icon: Smile,
    description: 'Complete mouth restoration and reconstruction',
    price: '₹2,00,000+',
    features: ['All Teeth Restored', 'Digital Planning', 'Custom Design', 'Permanent Solution', 'Natural Aesthetics'],
  },
  {
    id: 4,
    name: 'Smile Makeover',
    icon: Sparkles,
    description: 'Transform your smile with cosmetic procedures',
    price: '₹15,000+',
    features: ['Veneers', 'Whitening', 'Shaping', 'Gum Contouring', 'Digital Preview'],
  },
  {
    id: 5,
    name: 'Root Canal Treatment',
    icon: Shield,
    description: 'Painless root canal with latest technology',
    price: '₹5,000+',
    features: ['Single Visit', 'Painless', 'Laser Assisted', 'Digital Precision', 'Quick Recovery'],
  },
  {
    id: 6,
    name: 'Cosmetic Dentistry',
    icon: Palette,
    description: 'Enhance your smile aesthetics',
    price: '₹10,000+',
    features: ['Veneers', 'Bonding', 'Contouring', 'Whitening', 'Gum Treatment'],
  },
  {
    id: 7,
    name: 'Teeth Whitening',
    icon: Sun,
    description: 'Professional teeth brightening treatment',
    price: '₹8,000+',
    features: ['LED Whitening', 'Instant Results', 'Safe Procedure', 'Long Lasting', 'Sensitivity Free'],
  },
  {
    id: 8,
    name: 'Digital Smile Designing',
    icon: Monitor,
    description: 'AI-powered smile design and preview',
    price: '₹3,000+',
    features: ['3D Preview', 'AI Analysis', 'Custom Design', 'Before/After', 'Digital Workflow'],
  },
  {
    id: 9,
    name: 'Guided Implant Surgery',
    icon: Crosshair,
    description: 'Precision implant placement with 3D guides',
    price: '₹35,000+',
    features: ['3D Guided', 'Precision Placement', 'Minimal Invasive', 'Predictable Results', 'Faster Healing'],
  },
]

function ServiceCard({
  service,
  index,
}: {
  service: ServiceData
  index: number
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const Icon = service.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{
        duration: 0.5,
        delay: index * 0.08,
        ease: [0.25, 0.4, 0.25, 1],
      }}
    >
      <motion.div
        whileHover={{ y: -6, scale: 1.02 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className="h-full"
      >
        <Card
          className={`relative h-full overflow-hidden rounded-2xl border-slate-100 bg-white shadow-sm transition-all duration-300 hover:shadow-md hover:border-blue-200 ${
            isExpanded ? 'border-blue-200 shadow-md' : ''
          }`}
        >
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-blue-400/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{ opacity: isExpanded ? 1 : undefined }}
          />

          <CardHeader className="relative z-10 pb-0">
            <div className="flex items-start justify-between">
              <motion.div
                className="flex size-14 items-center justify-center rounded-xl bg-blue-50 transition-colors duration-300"
                whileHover={{
                  boxShadow: '0 0 20px rgba(59, 130, 246, 0.2), 0 0 40px rgba(59, 130, 246, 0.08)',
                }}
                style={{
                  boxShadow: isExpanded
                    ? '0 0 20px rgba(59, 130, 246, 0.2), 0 0 40px rgba(59, 130, 246, 0.08)'
                    : undefined,
                }}
              >
                <Icon className="size-7 text-blue-500" strokeWidth={1.8} />
              </motion.div>

              <Badge
                variant="outline"
                className="border-blue-200 bg-blue-50 text-blue-600 transition-colors"
              >
                <IndianRupee className="size-3" />
                {service.price.replace('₹', '')}
              </Badge>
            </div>

            <h3 className="mt-3 text-lg font-bold text-slate-800">
              {service.name}
            </h3>

            <p className="text-sm text-slate-400 leading-relaxed">
              {service.description}
            </p>
          </CardHeader>

          <CardContent className="relative z-10">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-blue-500/70">
              Starting from {service.price}
            </p>

            <ul className="space-y-1.5">
              {service.features.slice(0, 3).map((feature) => (
                <li key={feature} className="flex items-center gap-2 text-sm text-slate-500">
                  <CheckCircle2 className="size-3.5 shrink-0 text-blue-400/80" />
                  {feature}
                </li>
              ))}
            </ul>

            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.25, 0.4, 0.25, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pt-3">
                    <ul className="space-y-1.5">
                      {service.features.slice(3).map((feature) => (
                        <li key={feature} className="flex items-center gap-2 text-sm text-slate-500">
                          <CheckCircle2 className="size-3.5 shrink-0 text-blue-400/80" />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/50 p-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-blue-500/80 mb-2">
                        Why Choose {service.name}?
                      </p>
                      <ul className="space-y-1.5">
                        {service.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-2 text-xs text-slate-500/80">
                            <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-blue-400/60" />
                            {feature} — Experience state-of-the-art {feature.toLowerCase()} technology at Infinity India
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>

          <CardFooter className="relative z-10 flex items-center justify-between gap-2 pt-0">
            <button
              onClick={() => {
                setIsExpanded(!isExpanded)
              }}
              className="flex items-center gap-1 text-xs font-medium text-blue-500/80 transition-colors hover:text-blue-500"
            >
              {isExpanded ? 'Show Less' : 'Learn More'}
              {isExpanded ? (
                <ChevronUp className="size-3.5" />
              ) : (
                <ChevronDown className="size-3.5" />
              )}
            </button>

            <Button
              size="sm"
              className="gap-1.5 rounded-lg bg-blue-50 text-blue-600 shadow-none transition-all hover:bg-blue-100 hover:text-blue-700 border border-blue-200"
              onClick={() => {
                const el = document.getElementById('appointment')
                if (el) el.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              Book Now
              <ArrowRight className="size-3.5" />
            </Button>
          </CardFooter>
        </Card>
      </motion.div>
    </motion.div>
  )
}

export default function ServicesSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' })

  return (
    <section
      id="services"
      ref={sectionRef}
      className="relative py-24 px-4 overflow-hidden bg-white"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-radial-cyan opacity-40" />
      <div className="pointer-events-none absolute right-0 top-0 h-[600px] w-[600px] bg-gradient-radial-blue opacity-30" />

      <div className="relative z-10 mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
          className="mb-16 text-center"
        >
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={isInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mb-4 inline-block rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-blue-600"
          >
            What We Offer
          </motion.span>

          <h2 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            <span className="gradient-text">Our Premium Services</span>
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-400 sm:text-lg">
            World-Class Dental Solutions Powered by Advanced Technology
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service, index) => (
            <ServiceCard key={service.id} service={service} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
