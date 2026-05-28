'use client'

import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import { GraduationCap, Award, Star, CheckCircle2, Clock, Stethoscope } from 'lucide-react'

const specializations = [
  'Dental Implants',
  'Basal Implants',
  'Full Mouth Rehabilitation',
  'Cosmetic Dentistry',
  'Guided Implant Surgery',
  'Digital Smile Design',
]

const credentials = [
  'MDS - Prosthodontics & Crown Bridge',
  'Fellowship in Implantology (ICOI)',
  'Certified Basal Implantologist',
  'Guest Speaker — Cortico-Basal Implantology (2026)',
  'Advanced Training in Digital Dentistry',
  'Member - International Congress of Oral Implantologists',
  'Quickdent International Symposium Speaker',
  'Member - Indian Prosthodontic Society',
]

const achievements = [
  { value: '12,000+', label: 'Implants', icon: Stethoscope },
  { value: '12+', label: 'Years Experience', icon: Clock },
  { value: '4.9★', label: 'Patient Rating', icon: Star },
  { value: '1,000+', label: 'Smile Transformations', icon: Award },
]

const experienceTimeline = [
  { year: '2012', role: 'Started Practice', desc: 'Founded INFINITY INDIA Dental Centre' },
  { year: '2015', role: 'Advanced Implantology', desc: 'Specialized in basal & zygomatic implants' },
  { year: '2018', role: '5,000 Implant Milestone', desc: 'One of the fastest in eastern India' },
  { year: '2021', role: 'Digital Dentistry Integration', desc: 'Adopted 3D guided surgery & CAD/CAM' },
  { year: '2024', role: 'AI-Powered Diagnostics', desc: 'Integrated AI for precision treatment planning' },
]

const floatingBadges = [
  { text: '12+ Years', position: 'top-4 -right-4', delay: 0 },
  { text: '12000+ Implants', position: 'bottom-8 -right-6', delay: 0.5 },
  { text: '4.9★', position: '-top-2 -left-4', delay: 1 },
]

export default function DoctorSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const isSectionInView = useInView(sectionRef, { once: true, margin: '-100px' })

  const leftRef = useRef<HTMLDivElement>(null)
  const isLeftInView = useInView(leftRef, { once: true, margin: '-50px' })

  const rightRef = useRef<HTMLDivElement>(null)
  const isRightInView = useInView(rightRef, { once: true, margin: '-50px' })

  return (
    <section
      id="doctor"
      ref={sectionRef}
      className="py-24 px-4 relative overflow-hidden bg-slate-50/50"
    >
      <div className="absolute inset-0 bg-gradient-radial-blue opacity-40 pointer-events-none" />
      <div className="absolute inset-0 bg-grid-pattern opacity-20 pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isSectionInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-4 text-slate-900">
            Meet Your{' '}
            <span className="gradient-text">Doctor</span>
          </h2>
          <p className="text-lg md:text-xl text-slate-500">
            Excellence in Implant Dentistry
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          <motion.div
            ref={leftRef}
            initial={{ opacity: 0, x: -60 }}
            animate={isLeftInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="relative flex justify-center lg:justify-start"
          >
            <div className="relative max-w-sm w-full">
              <div className="absolute -inset-[2px] rounded-2xl bg-gradient-to-br from-blue-400 via-indigo-400 to-violet-400 opacity-50 blur-[1px]" />
              <div className="relative rounded-2xl overflow-hidden bg-white p-[2px] shadow-lg shadow-blue-500/10">
                <div className="relative rounded-2xl overflow-hidden floating-slow">
                  <img
                    src="/images/gallery/doctor-headshot.svg"
                    alt="Dr. Abhishek Kumar Dubey - Chief Dental Surgeon & Implantologist"
                    className="w-full h-auto object-cover rounded-2xl"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = "/images/doctor-portrait.png";
                    }}
                  />

                  <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
                    <div className="absolute w-full h-[1px] bg-gradient-to-r from-transparent via-blue-400/50 to-transparent animate-scan-line" />
                  </div>

                  <div className="absolute inset-0 holographic opacity-10 pointer-events-none rounded-2xl" />
                </div>
              </div>

              {floatingBadges.map((badge, index) => (
                <motion.div
                  key={badge.text}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={isLeftInView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ duration: 0.5, delay: 0.6 + badge.delay }}
                  className={`absolute ${badge.position} rounded-full px-3 py-1.5 bg-white/80 backdrop-blur-sm border border-blue-200 shadow-sm floating-delayed`}
                  style={{ animationDelay: `${index * 0.5}s` }}
                >
                  <span className="text-xs font-bold text-blue-600 whitespace-nowrap">
                    {badge.text}
                  </span>
                </motion.div>
              ))}

              <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-gradient-radial-cyan opacity-30 blur-2xl pointer-events-none" />
              <div className="absolute -top-6 -right-6 w-24 h-24 bg-gradient-radial-blue opacity-30 blur-2xl pointer-events-none" />
            </div>
          </motion.div>

          <motion.div
            ref={rightRef}
            initial={{ opacity: 0, x: 60 }}
            animate={isRightInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
            className="space-y-6"
          >
            <div>
              <h3 className="text-3xl md:text-4xl font-bold mb-2 text-slate-900">
                Dr. Abhishek Kumar Dubey
              </h3>
              <p className="text-blue-600 font-semibold text-lg flex items-center gap-2">
                <Stethoscope className="w-5 h-5" />
                Chief Dental Surgeon &amp; Implantologist
              </p>
            </div>

            <p className="text-slate-600 leading-relaxed">
              With over 12 years of dedicated practice in implant dentistry, Dr. Abhishek Kumar
              Dubey has established himself as one of eastern India&apos;s most trusted dental
              implantologists. His commitment to precision, innovation, and patient-first care has
              resulted in over 12,000 successful implant procedures and countless transformed
              smiles.
            </p>

            <div className="flex flex-wrap gap-2">
              {specializations.map((spec, index) => (
                <motion.span
                  key={spec}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={isRightInView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ duration: 0.4, delay: 0.4 + index * 0.08 }}
                  className="rounded-full px-4 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 hover:border-blue-300 hover:shadow-sm transition-all duration-300 cursor-default"
                >
                  {spec}
                </motion.span>
              ))}
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-3 flex items-center gap-2 text-slate-800">
                <GraduationCap className="w-5 h-5 text-blue-500" />
                <span className="gradient-text-cyan">Experience Timeline</span>
              </h4>
              <div className="relative">
                <div className="absolute left-[15px] top-2 bottom-2 w-[2px] bg-gradient-to-b from-indigo-400 via-blue-400 to-violet-400 opacity-40" />

                <div className="space-y-3">
                  {experienceTimeline.map((item, index) => (
                    <motion.div
                      key={item.year}
                      initial={{ opacity: 0, x: 20 }}
                      animate={isRightInView ? { opacity: 1, x: 0 } : {}}
                      transition={{ duration: 0.5, delay: 0.6 + index * 0.12 }}
                      className="flex items-start gap-4 pl-1"
                    >
                      <div className="relative z-10 flex-shrink-0 mt-1.5">
                        <div className="w-[10px] h-[10px] rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.4)]" />
                      </div>

                      <div className="rounded-lg px-4 py-2.5 flex-1 group transition-all duration-300 bg-white border border-slate-200/60 shadow-sm hover:border-blue-200 hover:shadow-md">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-indigo-600 font-bold text-sm">{item.year}</span>
                          <span className="text-slate-800 font-semibold text-sm">{item.role}</span>
                        </div>
                        <p className="text-slate-500 text-xs">{item.desc}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-3 flex items-center gap-2 text-slate-800">
                <Award className="w-5 h-5 text-blue-500" />
                <span className="gradient-text-cyan">Credentials &amp; Certifications</span>
              </h4>
              <div className="grid sm:grid-cols-2 gap-2">
                {credentials.map((cred, index) => (
                  <motion.div
                    key={cred}
                    initial={{ opacity: 0, y: 10 }}
                    animate={isRightInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.4, delay: 0.8 + index * 0.08 }}
                    className="flex items-start gap-2 text-sm"
                  >
                    <CheckCircle2 className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-600">{cred}</span>
                  </motion.div>
                ))}
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={isRightInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 1.2 }}
            >
              <button
                onClick={() => {
                  const el = document.getElementById('appointment')
                  if (el) el.scrollIntoView({ behavior: 'smooth' })
                }}
                className="relative group inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-semibold text-base overflow-hidden transition-all duration-300 hover:scale-[1.03] shadow-lg shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30"
              >
                <span className="relative z-10">Book Consultation with Dr. Dubey</span>
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-violet-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </button>
            </motion.div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isSectionInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.6 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16"
        >
          {achievements.map((achievement, index) => {
            const Icon = achievement.icon
            return (
              <motion.div
                key={achievement.label}
                initial={{ opacity: 0, y: 20 }}
                animate={isSectionInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.8 + index * 0.1 }}
                className="rounded-xl p-5 text-center group transition-all duration-300 bg-white border border-slate-200/60 shadow-sm hover:border-blue-200 hover:shadow-md hover:shadow-blue-500/5 cursor-default"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 mb-3 group-hover:bg-blue-100 transition-colors duration-300">
                  <Icon className="w-6 h-6 text-blue-500" />
                </div>
                <div className="text-2xl md:text-3xl font-bold gradient-text mb-1">
                  {achievement.value}
                </div>
                <div className="text-sm text-slate-500">
                  {achievement.label}
                </div>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
