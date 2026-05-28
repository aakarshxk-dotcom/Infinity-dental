'use client'

import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { Star, Quote, MessageSquareHeart } from 'lucide-react'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from '@/components/ui/carousel'
import Autoplay from 'embla-carousel-autoplay'

interface TestimonialData {
  id: number
  name: string
  review: string
  treatment: string
  rating: number
}

const TESTIMONIALS: TestimonialData[] = [
  {
    id: 1,
    name: 'Rajesh Kumar',
    review: 'Best dental implant experience! Dr. Dubey is incredibly skilled. The entire process was smooth and painless. I can finally eat and smile with confidence again.',
    treatment: 'Dental Implants',
    rating: 5,
  },
  {
    id: 2,
    name: 'Priya Sharma',
    review: 'My smile makeover changed my life. Highly recommend! The veneers look so natural and the whitening results are amazing. Everyone compliments my new smile.',
    treatment: 'Smile Makeover',
    rating: 5,
  },
  {
    id: 3,
    name: 'Amit Singh',
    review: 'Painless root canal treatment. Modern clinic with great staff. The technology they use is top-notch and the whole experience was surprisingly comfortable.',
    treatment: 'Root Canal',
    rating: 5,
  },
  {
    id: 4,
    name: 'Sunita Devi',
    review: 'Full mouth rehabilitation at its best. Very satisfied. Dr. Dubey and his team restored my entire smile. I feel like I have a new set of teeth!',
    treatment: 'Full Mouth Rehab',
    rating: 5,
  },
  {
    id: 5,
    name: 'Vikram Patel',
    review: 'The basal implant technique is revolutionary. Quick recovery! I got my implants loaded the same day and was eating normally within a week.',
    treatment: 'Basal Implants',
    rating: 5,
  },
  {
    id: 6,
    name: 'Anita Gupta',
    review: 'Digital smile designing gave me the perfect preview before treatment. I knew exactly what my smile would look like. The final result matched perfectly!',
    treatment: 'Digital Smile Design',
    rating: 5,
  },
]

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`size-4 ${
            i < rating
              ? 'fill-amber-400 text-amber-400'
              : 'fill-transparent text-slate-200'
          }`}
        />
      ))}
    </div>
  )
}

function TestimonialCard({ testimonial }: { testimonial: TestimonialData }) {
  return (
    <motion.div
      whileHover={{
        y: -4,
        transition: { type: 'spring', stiffness: 300, damping: 20 },
      }}
      className="h-full"
    >
      <div className="bg-white group relative h-full overflow-hidden rounded-2xl border border-slate-100 p-6 shadow-sm transition-all duration-300 hover:shadow-md hover:border-blue-200">
        <div className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(59,130,246,0.03) 0%, transparent 70%)',
          }}
        />

        <div className="absolute -top-2 -right-2 opacity-[0.04] transition-opacity duration-300 group-hover:opacity-[0.08]">
          <Quote className="size-28 text-blue-400" />
        </div>

        <div className="relative z-10 mb-4 flex items-start justify-between">
          <Quote className="size-8 text-blue-200" />
          <StarRating rating={testimonial.rating} />
        </div>

        <p className="relative z-10 mb-5 text-sm leading-relaxed text-slate-500 sm:text-base">
          &ldquo;{testimonial.review}&rdquo;
        </p>

        <div className="relative z-10 mb-4 h-px bg-gradient-to-r from-transparent via-blue-200 to-transparent" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200 text-sm font-bold text-blue-600">
            {testimonial.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-slate-800 truncate">
              {testimonial.name}
            </h4>
            <p className="text-xs text-blue-500/70">{testimonial.treatment}</p>
          </div>
        </div>

        <div className="absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-blue-400/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </div>
    </motion.div>
  )
}

export default function TestimonialsSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' })

  return (
    <section
      id="testimonials"
      ref={sectionRef}
      className="relative py-24 px-4 overflow-hidden bg-white"
    >
      <div className="pointer-events-none absolute right-0 top-0 h-[500px] w-[500px] bg-gradient-radial-cyan opacity-30" />
      <div className="pointer-events-none absolute left-0 bottom-0 h-[400px] w-[400px] bg-gradient-radial-blue opacity-20" />

      <div className="relative z-10 mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
          className="mb-14 text-center"
        >
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={isInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-blue-600"
          >
            <MessageSquareHeart className="size-3.5" />
            Testimonials
          </motion.span>

          <h2 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            <span className="gradient-text">Patient Stories</span>
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-400 sm:text-lg">
            Hear From Our Happy Patients
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.25, 0.4, 0.25, 1] }}
          className="hidden lg:grid grid-cols-3 gap-6"
        >
          {TESTIMONIALS.map((testimonial, index) => (
            <motion.div
              key={testimonial.id}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{
                duration: 0.4,
                delay: 0.2 + index * 0.08,
                ease: [0.25, 0.4, 0.25, 1],
              }}
            >
              <TestimonialCard testimonial={testimonial} />
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.25, 0.4, 0.25, 1] }}
          className="lg:hidden"
        >
          <Carousel
            opts={{
              align: 'start',
              loop: true,
            }}
            plugins={[
              Autoplay({
                delay: 4000,
                stopOnInteraction: true,
                stopOnMouseEnter: true,
              }),
            ]}
            className="w-full"
          >
            <CarouselContent className="-ml-4">
              {TESTIMONIALS.map((testimonial) => (
                <CarouselItem key={testimonial.id} className="pl-4 basis-full sm:basis-1/2">
                  <TestimonialCard testimonial={testimonial} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-2 border-slate-200 bg-white/80 text-slate-500 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 shadow-sm" />
            <CarouselNext className="right-2 border-slate-200 bg-white/80 text-slate-500 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 shadow-sm" />
          </Carousel>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-14 text-center"
        >
          <p className="text-sm text-slate-400 mb-4">
            Join our family of 1,000+ happy patients
          </p>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 px-6 py-3 text-sm font-medium text-blue-600 shadow-sm transition-all hover:shadow-md hover:from-blue-100 hover:to-indigo-100"
            onClick={() => {
              const el = document.getElementById('appointment')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
          >
            Book Your Appointment
          </motion.button>
        </motion.div>
      </div>
    </section>
  )
}
