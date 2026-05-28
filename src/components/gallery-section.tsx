'use client'

import { useState, useRef } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import {
  Filter,
  Eye,
  ArrowRight,
  Award,
  Stethoscope,
  Cpu,
  GraduationCap,
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import Image from 'next/image'

type Category = 'all' | 'technology' | 'achievements' | 'events' | 'clinic'

interface GalleryItem {
  id: number
  src: string
  alt: string
  title: string
  description: string
  category: Category
  icon: React.ElementType
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 1,
    src: '/images/gallery/implant-product-1.svg',
    alt: 'Advanced dental implant with threaded design for superior osseointegration',
    title: 'Premium Dental Implant',
    description: 'Titanium implant with advanced thread design for maximum bone integration',
    category: 'technology',
    icon: Stethoscope,
  },
  {
    id: 2,
    src: '/images/gallery/implant-product-2.svg',
    alt: 'Dental implant abutment and fixture system',
    title: 'Implant Abutment System',
    description: 'Precision-engineered abutment for natural-looking restorations',
    category: 'technology',
    icon: Stethoscope,
  },
  {
    id: 3,
    src: '/images/gallery/implant-product-3.svg',
    alt: 'Complete dental implant fixture with coronal platform',
    title: 'Complete Implant Fixture',
    description: 'Full implant system with smooth coronal platform for prosthetic attachment',
    category: 'technology',
    icon: Stethoscope,
  },
  {
    id: 4,
    src: '/images/gallery/certificate-appreciation.svg',
    alt: 'Certificate of Appreciation awarded to Dr. Abhishek Kumar Dubey',
    title: 'Certificate of Appreciation',
    description: 'Awarded to Dr. Abhishek Kumar Dubey for expertise in Cortico-Basal Implantology',
    category: 'achievements',
    icon: Award,
  },
  {
    id: 5,
    src: '/images/gallery/symposium-poster.svg',
    alt: 'Quickdent International Implant Symposium - Immediate Loading 360\u00b0 Phuket 2026',
    title: 'International Implant Symposium',
    description: 'Quickdent International Implant Symposium \u2014 Advances in Modern Implantology',
    category: 'events',
    icon: GraduationCap,
  },
  {
    id: 6,
    src: '/images/gallery/implant-package.svg',
    alt: 'OSSI Implant Package - Dental implant treatment package',
    title: 'OSSI Implant Package',
    description: 'Premium implant package with international conference & luxury stay',
    category: 'events',
    icon: Sparkles,
  },
  {
    id: 7,
    src: '/images/gallery/flexipack-package.svg',
    alt: 'Flexipack Implant & MU Package - Comprehensive dental implant solution',
    title: 'Flexipack Implant Package',
    description: 'Complete implant solution with 75 OSSI implants and MU components',
    category: 'events',
    icon: Sparkles,
  },
  {
    id: 8,
    src: '/images/gallery/fellowship-ad.svg',
    alt: 'Oral Implantology Fellowship program at INFINITY INDIA',
    title: 'Implantology Fellowship',
    description: 'Advanced fellowship program in oral implantology for dental professionals',
    category: 'events',
    icon: GraduationCap,
  },
  {
    id: 9,
    src: '/images/gallery/implant-fellowship.svg',
    alt: 'Dental implant fellowship training program',
    title: 'Implant Training Program',
    description: 'Comprehensive hands-on training in modern dental implant techniques',
    category: 'events',
    icon: GraduationCap,
  },
  {
    id: 10,
    src: '/images/gallery/doctor-headshot.svg',
    alt: 'Dr. Abhishek Kumar Dubey - Chief Dental Surgeon & Implantologist',
    title: 'Dr. Abhishek Kumar Dubey',
    description: 'Chief Dental Surgeon & Implantologist with 12+ years of experience',
    category: 'clinic',
    icon: Stethoscope,
  },
  {
    id: 11,
    src: '/images/gallery/clinic-interior.svg',
    alt: 'INFINITY INDIA Dental Clinic Interior - Modern dental treatment facility',
    title: 'Our Clinic Interior',
    description: 'State-of-the-art dental treatment facility with modern equipment',
    category: 'clinic',
    icon: Stethoscope,
  },
]

const CATEGORIES: { value: Category; label: string; icon: React.ElementType }[] = [
  { value: 'all', label: 'All', icon: Filter },
  { value: 'technology', label: 'Technology', icon: Cpu },
  { value: 'achievements', label: 'Achievements', icon: Award },
  { value: 'events', label: 'Events', icon: GraduationCap },
  { value: 'clinic', label: 'Clinic', icon: Stethoscope },
]

function Lightbox({
  item,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: {
  item: GalleryItem
  onClose: () => void
  onPrev: () => void
  onNext: () => void
  hasPrev: boolean
  hasNext: boolean
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-[101] flex size-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/70 backdrop-blur-sm transition-all hover:bg-white/20 hover:text-white"
      >
        <X className="size-5" />
      </button>

      {hasPrev && (
        <button
          onClick={(e) => { e.stopPropagation(); onPrev() }}
          className="absolute left-4 z-[101] flex size-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/70 backdrop-blur-sm transition-all hover:bg-white/20 hover:text-white"
        >
          <ChevronLeft className="size-6" />
        </button>
      )}

      {hasNext && (
        <button
          onClick={(e) => { e.stopPropagation(); onNext() }}
          className="absolute right-4 z-[101] flex size-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/70 backdrop-blur-sm transition-all hover:bg-white/20 hover:text-white"
        >
          <ChevronRight className="size-6" />
        </button>
      )}

      <motion.div
        key={item.id}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.3, ease: [0.25, 0.4, 0.25, 1] }}
        className="relative max-h-[85vh] max-w-[90vw] overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Image
          src={item.src}
          alt={item.alt}
          width={1200}
          height={800}
          className="max-h-[85vh] w-auto object-contain rounded-2xl"
          priority
        />

        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-6 rounded-b-2xl">
          <div className="flex items-center gap-2 mb-2">
            <item.icon className="size-4 text-blue-400" />
            <span className="text-xs font-medium uppercase tracking-wider text-blue-400">
              {item.category}
            </span>
          </div>
          <h3 className="text-xl font-bold text-white">{item.title}</h3>
          <p className="text-sm text-white/70 mt-1">{item.description}</p>
        </div>
      </motion.div>
    </motion.div>
  )
}

function GalleryCard({
  item,
  index,
  onClick,
}: {
  item: GalleryItem
  index: number
  onClick: () => void
}) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      transition={{
        duration: 0.4,
        delay: index * 0.06,
        ease: [0.25, 0.4, 0.25, 1],
      }}
      className="group"
    >
      <motion.div
        whileHover={{ y: -5 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className="bg-white relative overflow-hidden rounded-2xl border border-slate-100 shadow-sm transition-all duration-300 hover:shadow-md hover:border-blue-200 cursor-pointer"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={onClick}
      >
        <div className="relative h-56 sm:h-64 w-full overflow-hidden">
          <Image
            src={item.src}
            alt={item.alt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />

          <div className="absolute top-3 left-3 z-10">
            <div className="flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-sm px-3 py-1 border border-slate-200">
              <item.icon className="size-3 text-blue-500" />
              <span className="text-[10px] font-medium uppercase tracking-wider text-blue-600">
                {item.category}
              </span>
            </div>
          </div>

          <AnimatePresence>
            {isHovered && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 z-10 flex items-center justify-center bg-black/30 backdrop-blur-sm"
              >
                <div className="flex items-center gap-2 rounded-full border border-blue-300/30 bg-white/70 backdrop-blur-sm px-5 py-2.5 text-blue-600 transition-all hover:bg-white/90">
                  <Eye className="size-4" />
                  <span className="text-sm font-medium">View</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="p-4">
          <h4 className="text-sm font-bold text-slate-800 group-hover:text-blue-600 transition-colors line-clamp-1">
            {item.title}
          </h4>
          <p className="mt-1 text-xs text-slate-400 line-clamp-2">
            {item.description}
          </p>
        </div>

        <div className="h-[2px] bg-gradient-to-r from-transparent via-blue-400/50 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </motion.div>
    </motion.div>
  )
}

export default function GallerySection() {
  const sectionRef = useRef<HTMLElement>(null)
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' })
  const [activeCategory, setActiveCategory] = useState<Category>('all')
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null)

  const filteredItems =
    activeCategory === 'all'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((t) => t.category === activeCategory)

  const currentIndex = lightboxItem
    ? filteredItems.findIndex((i) => i.id === lightboxItem.id)
    : -1

  return (
    <section
      id="gallery"
      ref={sectionRef}
      className="relative py-24 px-4 overflow-hidden bg-[#f8fafc]"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-radial-cyan opacity-30" />
      <div className="pointer-events-none absolute left-0 bottom-0 h-[500px] w-[500px] bg-gradient-radial-blue opacity-20" />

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
            <Filter className="size-3.5" />
            Our Gallery
          </motion.span>

          <h2 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            <span className="gradient-text">Clinic Gallery</span>
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-400 sm:text-lg">
            Explore Our Technology, Achievements & Events
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.25, 0.4, 0.25, 1] }}
          className="mb-12"
        >
          <div
            className="bg-white relative overflow-hidden rounded-2xl border border-slate-100 p-1 shadow-sm transition-all duration-300 hover:shadow-md hover:border-blue-200 cursor-pointer"
            onClick={() => setLightboxItem(GALLERY_ITEMS[3])}
          >
            <div className="relative h-56 sm:h-72 md:h-80 w-full overflow-hidden rounded-xl">
              <Image
                src="/images/gallery/certificate-appreciation.svg"
                alt="Certificate of Appreciation - Dr. Abhishek Kumar Dubey"
                fill
                sizes="(max-width: 768px) 100vw, 80vw"
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-6">
                <div className="flex items-center gap-2 mb-2">
                  <Award className="size-5 text-blue-400" />
                  <span className="text-xs font-medium uppercase tracking-wider text-blue-400">
                    Achievement
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-white sm:text-3xl">
                  Certificate of Appreciation
                </h3>
                <p className="mt-1 text-sm text-white/70 sm:text-base">
                  Dr. Abhishek Kumar Dubey — Guest Speaker on Cortico-Basal Implantology
                </p>
                <Button
                  size="sm"
                  className="mt-3 gap-2 rounded-full bg-white/20 text-white shadow-none border border-white/30 hover:bg-white/30 backdrop-blur-sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    setLightboxItem(GALLERY_ITEMS[3])
                  }}
                >
                  View Full Certificate
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5, delay: 0.25, ease: [0.25, 0.4, 0.25, 1] }}
          className="mb-10 flex justify-center"
        >
          <Tabs
            value={activeCategory}
            onValueChange={(v) => setActiveCategory(v as Category)}
          >
            <TabsList className="bg-white rounded-full border border-slate-200 p-1 flex-wrap shadow-sm">
              {CATEGORIES.map((cat) => (
                <TabsTrigger
                  key={cat.value}
                  value={cat.value}
                  className="rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-all data-[state=active]:bg-blue-50 data-[state=active]:text-blue-600 gap-1.5"
                >
                  <cat.icon className="size-3.5" />
                  <span className="hidden sm:inline">{cat.label}</span>
                  <span className="sm:hidden">{cat.label.slice(0, 5)}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item, index) => (
              <GalleryCard
                key={item.id}
                item={item}
                index={index}
                onClick={() => setLightboxItem(item)}
              />
            ))}
          </AnimatePresence>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-12 text-center"
        >
          <p className="text-sm text-slate-400 mb-4">
            Click any image to view in full screen
          </p>
          <Button
            className="gap-2 rounded-full bg-blue-50 text-blue-600 shadow-none border border-blue-200 hover:bg-blue-100 hover:shadow-sm"
            onClick={() => {
              const el = document.getElementById('appointment')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
          >
            Book Your Consultation
            <ArrowRight className="size-4" />
          </Button>
        </motion.div>
      </div>

      <AnimatePresence>
        {lightboxItem && (
          <Lightbox
            item={lightboxItem}
            onClose={() => setLightboxItem(null)}
            onPrev={() => {
              if (currentIndex > 0) {
                setLightboxItem(filteredItems[currentIndex - 1])
              }
            }}
            onNext={() => {
              if (currentIndex < filteredItems.length - 1) {
                setLightboxItem(filteredItems[currentIndex + 1])
              }
            }}
            hasPrev={currentIndex > 0}
            hasNext={currentIndex < filteredItems.length - 1}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
