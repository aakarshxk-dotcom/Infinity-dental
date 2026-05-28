'use client'

import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import { Shield, Cpu, Scan, Globe, Heart, Award } from 'lucide-react'

const features = [
  { icon: Shield, label: 'Advanced Implant Technology' },
  { icon: Cpu, label: 'Digital Smile Design' },
  { icon: Scan, label: '3D Guided Surgery' },
  { icon: Globe, label: 'International Standards' },
  { icon: Heart, label: 'Pain-Free Procedures' },
  { icon: Award, label: 'Lifetime Warranty on Implants' },
]

const milestones = [
  { year: '2012', event: 'Founded', description: 'INFINITY INDIA established in Patna' },
  { year: '2018', event: '5,000 Implants', description: 'Milestone of 5,000 successful implants' },
  { year: '2022', event: '10,000 Implants', description: 'Crossed 10,000 successful implant procedures' },
  { year: '2024', event: 'AI Integration', description: 'AI-powered diagnostics & treatment planning' },
]

export default function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const isSectionInView = useInView(sectionRef, { once: true, margin: '-100px' })

  const leftRef = useRef<HTMLDivElement>(null)
  const isLeftInView = useInView(leftRef, { once: true, margin: '-50px' })

  const rightRef = useRef<HTMLDivElement>(null)
  const isRightInView = useInView(rightRef, { once: true, margin: '-50px' })

  return (
    <section
      id="about"
      ref={sectionRef}
      className="py-24 px-4 relative overflow-hidden bg-white"
    >
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.15] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-radial-cyan pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isSectionInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-4 text-slate-900">
            About{' '}
            <span className="gradient-text">INFINITY INDIA</span>
          </h2>
          <p className="text-lg md:text-xl text-slate-500">
            Where Technology Meets Compassion
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div
            ref={leftRef}
            initial={{ opacity: 0, x: -60 }}
            animate={isLeftInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="relative"
          >
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-md bg-white">
              <img
                src="/images/clinic-reception.png"
                alt="INFINITY INDIA Clinic Reception"
                className="w-full h-auto object-cover rounded-2xl"
              />
              <div className="absolute inset-0 holographic opacity-20 pointer-events-none rounded-2xl" />
              <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
                <div className="absolute w-full h-[2px] bg-gradient-to-r from-transparent via-blue-400 to-transparent opacity-60 animate-[scan-line_4s_ease-in-out_infinite]" />
              </div>
            </div>

            <div className="absolute -top-3 -left-3 w-8 h-8 border-t-2 border-l-2 border-blue-400 rounded-tl-lg opacity-40" />
            <div className="absolute -bottom-3 -right-3 w-8 h-8 border-b-2 border-r-2 border-blue-400 rounded-br-lg opacity-40" />
            <div className="absolute -inset-4 bg-gradient-radial-cyan opacity-30 -z-10 blur-2xl" />
          </motion.div>

          <motion.div
            ref={rightRef}
            initial={{ opacity: 0, x: 60 }}
            animate={isRightInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
            className="space-y-8"
          >
            <div>
              <p className="text-slate-700 text-lg leading-relaxed">
                INFINITY INDIA Dental Surgery &amp; Implant Centre is a world-class dental implant
                centre in Patna, renowned for delivering cutting-edge implantology with
                compassionate patient care. Equipped with the latest 3D imaging, guided surgery
                systems, and AI-assisted diagnostics, we transform smiles with precision and
                confidence.
              </p>
              <p className="text-slate-500 text-base leading-relaxed mt-3">
                With over a decade of expertise and thousands of successful implant procedures,
                INFINITY INDIA stands as eastern India&apos;s premier destination for advanced dental
                rehabilitation and aesthetic dentistry.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {features.map((feature, index) => {
                const Icon = feature.icon
                return (
                  <motion.div
                    key={feature.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={isRightInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.5, delay: 0.3 + index * 0.1 }}
                    className="bg-white rounded-xl p-4 text-center group cursor-default transition-all duration-300 border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200"
                  >
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-blue-50 mb-2 group-hover:bg-blue-100 transition-colors duration-300">
                      <Icon className="w-5 h-5 text-blue-500" />
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-slate-600 group-hover:text-slate-800 transition-colors duration-300">
                      {feature.label}
                    </p>
                  </motion.div>
                )
              })}
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-4 text-blue-600">Our Journey</h3>
              <div className="relative">
                <div className="absolute left-[15px] top-2 bottom-2 w-[2px] bg-gradient-to-b from-blue-400 via-blue-500 to-indigo-400 opacity-30" />

                <div className="space-y-4">
                  {milestones.map((milestone, index) => (
                    <motion.div
                      key={milestone.year}
                      initial={{ opacity: 0, x: 20 }}
                      animate={isRightInView ? { opacity: 1, x: 0 } : {}}
                      transition={{ duration: 0.5, delay: 0.6 + index * 0.15 }}
                      className="flex items-start gap-4 pl-1"
                    >
                      <div className="relative z-10 flex-shrink-0 mt-1">
                        <div className="w-[10px] h-[10px] rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.3)]" />
                      </div>

                      <div className="bg-white rounded-lg px-4 py-3 flex-1 transition-all duration-300 border border-slate-100 shadow-sm hover:shadow-md">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-blue-600 font-bold text-sm">{milestone.year}</span>
                          <span className="text-slate-800 font-semibold text-sm">{milestone.event}</span>
                        </div>
                        <p className="text-slate-400 text-xs">{milestone.description}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
