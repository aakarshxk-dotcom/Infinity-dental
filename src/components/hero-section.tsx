'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useMounted } from '@/hooks/use-mounted'
import Image from 'next/image'
import {
  motion,
  useMotionValue,
  useTransform,
  useScroll,
  animate,
  AnimatePresence,
} from 'framer-motion'
import { Sparkles, Star, ArrowRight, ChevronDown } from 'lucide-react'

function AnimatedCounter({
  target,
  suffix = '',
  duration = 2,
  delay = 0,
}: {
  target: number
  suffix?: string
  duration?: number
  delay?: number
}) {
  const mounted = useMounted()
  const count = useMotionValue(0)
  const rounded = useTransform(count, (v) => {
    if (target >= 1000) {
      return Math.floor(v).toLocaleString('en-US')
    }
    if (target < 10) {
      return v.toFixed(1)
    }
    return `${Math.floor(v)}`
  })
  const [display, setDisplay] = useState('0')

  useEffect(() => {
    const controls = animate(count, target, {
      duration,
      delay,
      ease: 'easeOut',
    })
    const unsubscribe = rounded.on('change', (v) => setDisplay(v))
    return () => {
      controls.stop()
      unsubscribe()
    }
  }, [count, target, duration, delay, rounded])

  if (!mounted) {
    return (
      <span className="tabular-nums">
        {target >= 1000 ? Math.floor(target).toLocaleString('en-US') : target < 10 ? target.toFixed(1) : `${target}`}
        {suffix}
      </span>
    )
  }

  return (
    <span className="tabular-nums">
      {display}
      {suffix}
    </span>
  )
}

function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationId: number
    let particles: Array<{
      x: number
      y: number
      vx: number
      vy: number
      radius: number
      opacity: number
      pulseSpeed: number
      pulseOffset: number
    }> = []

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    const createParticles = () => {
      const count = Math.min(50, Math.floor(window.innerWidth / 20))
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.2,
        vy: (Math.random() - 0.5) * 0.2,
        radius: Math.random() * 2 + 0.5,
        opacity: Math.random() * 0.3 + 0.05,
        pulseSpeed: Math.random() * 0.02 + 0.01,
        pulseOffset: Math.random() * Math.PI * 2,
      }))
    }

    const draw = (time: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy

        if (p.x < 0) p.x = canvas.width
        if (p.x > canvas.width) p.x = 0
        if (p.y < 0) p.y = canvas.height
        if (p.y > canvas.height) p.y = 0

        const pulse = Math.sin(time * p.pulseSpeed + p.pulseOffset) * 0.3 + 0.7
        const currentOpacity = p.opacity * pulse

        const gradient = ctx.createRadialGradient(
          p.x, p.y, 0,
          p.x, p.y, p.radius * 4
        )
        gradient.addColorStop(0, `rgba(59, 130, 246, ${currentOpacity})`)
        gradient.addColorStop(0.5, `rgba(59, 130, 246, ${currentOpacity * 0.3})`)
        gradient.addColorStop(1, `rgba(59, 130, 246, 0)`)

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius * 4, 0, Math.PI * 2)
        ctx.fillStyle = gradient
        ctx.fill()

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(59, 130, 246, ${currentOpacity})`
        ctx.fill()
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x
          const dy = particles[i].y - particles[j].y
          const dist = Math.sqrt(dx * dx + dy * dy)

          if (dist < 120) {
            const lineOpacity = (1 - dist / 120) * 0.08
            ctx.beginPath()
            ctx.moveTo(particles[i].x, particles[i].y)
            ctx.lineTo(particles[j].x, particles[j].y)
            ctx.strokeStyle = `rgba(59, 130, 246, ${lineOpacity})`
            ctx.lineWidth = 0.5
            ctx.stroke()
          }
        }
      }

      animationId = requestAnimationFrame(draw)
    }

    resize()
    createParticles()
    animationId = requestAnimationFrame(draw)

    window.addEventListener('resize', () => {
      resize()
      createParticles()
    })

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-0"
      aria-hidden="true"
    />
  )
}

function FloatingDentalIcons() {
  const icons = [
    { Icon: ToothIcon, top: '8%', left: '5%', size: 28, delay: 0 },
    { Icon: ImplantIcon, top: '20%', right: '8%', size: 24, delay: 0.5 },
    { Icon: ToothIcon, bottom: '25%', left: '10%', size: 20, delay: 1 },
    { Icon: ImplantIcon, bottom: '15%', right: '15%', size: 22, delay: 1.5 },
    { Icon: ToothIcon, top: '45%', left: '2%', size: 18, delay: 0.8 },
    { Icon: ImplantIcon, top: '60%', right: '5%', size: 26, delay: 1.2 },
  ]

  return (
    <>
      {icons.map((item, i) => (
        <motion.div
          key={i}
          className="pointer-events-none absolute z-[1] opacity-[0.04]"
          style={{
            top: item.top,
            left: item.left,
            right: item.right,
            bottom: item.bottom,
          }}
          animate={{
            y: [0, -12, 0],
            rotate: [0, 5, -5, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: item.delay,
          }}
        >
          <item.Icon size={item.size} />
        </motion.div>
      ))}
    </>
  )
}

function ToothIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="text-blue-400"
    >
      <path d="M12 2C9.5 2 7 3.5 7 6c0 1.5.5 2.5 1 3.5.5 1 1 2.5 1 4.5 0 2 .5 5 1.5 7 .3.6.8 1 1.5 1s1.2-.4 1.5-1c1-2 1.5-5 1.5-7 0-2 .5-3.5 1-4.5S17 7.5 17 6c0-2.5-2.5-4-5-4z" />
    </svg>
  )
}

function ImplantIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="text-blue-400"
    >
      <path d="M9 2h6l-1 6H10L9 2z" />
      <path d="M10 8l-1 2h6l-1-2" />
      <path d="M9.5 10l-.5 2h6l-.5-2" />
      <path d="M9 12l-.5 2h7L15 12" />
      <path d="M8.5 14l-.3 1.5h7.6L15.5 14" />
      <path d="M8 16.5c0 1.5 1.5 3.5 4 3.5s4-2 4-3.5" />
    </svg>
  )
}

function HolographicRing() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <motion.div
        className="absolute h-[340px] w-[340px] rounded-full md:h-[420px] md:w-[420px]"
        style={{
          border: '1.5px solid rgba(59, 130, 246, 0.12)',
          boxShadow:
            '0 0 30px rgba(59, 130, 246, 0.05), inset 0 0 30px rgba(59, 130, 246, 0.02)',
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
      >
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <div
            key={deg}
            className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2"
            style={{
              transform: `rotate(${deg}deg) translateY(-170px) md:translateY(-210px)`,
              transformOrigin: '0 0',
            }}
          >
            <div className="h-2 w-2 rounded-full bg-blue-400/30 shadow-[0_0_8px_rgba(59,130,246,0.3)]" />
          </div>
        ))}
      </motion.div>

      <motion.div
        className="absolute h-[300px] w-[300px] rounded-full md:h-[380px] md:w-[380px]"
        style={{
          border: '1px dashed rgba(59, 130, 246, 0.08)',
        }}
        animate={{ rotate: -360 }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  )
}

export default function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })

  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '30%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0])
  const contentY = useTransform(scrollYProgress, [0, 0.5], [0, 80])

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.3,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 30, filter: 'blur(10px)' },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: {
        duration: 0.7,
        ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number],
      },
    },
  }

  const wordVariants = {
    hidden: { opacity: 0, y: 20, filter: 'blur(8px)' },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: {
        duration: 0.5,
        ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number],
      },
    },
  }

  const counterData = [
    { value: 12000, suffix: '+', label: 'Implants', delay: 0 },
    { value: 12, suffix: '+', label: 'Years', delay: 0.2 },
    { value: 4.9, suffix: '★', label: 'Rating', delay: 0.4 },
    { value: 1000, suffix: '+', label: 'Happy Smiles', delay: 0.6 },
  ]

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative min-h-screen overflow-hidden bg-gradient-to-br from-white via-blue-50 to-white"
    >
      <motion.div
        className="absolute inset-0 z-0"
        style={{ y: backgroundY }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white via-[#eef6ff] to-white" />

        <div className="absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full bg-[radial-gradient(ellipse,rgba(59,130,246,0.05)_0%,transparent_70%)]" />

        <div className="absolute -bottom-40 -left-40 h-[500px] w-[500px] rounded-full bg-[radial-gradient(ellipse,rgba(99,102,241,0.04)_0%,transparent_70%)]" />

        <div className="absolute left-1/2 top-1/2 h-[800px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(59,130,246,0.03)_0%,transparent_60%)]" />

        <div className="bg-grid-pattern absolute inset-0 opacity-[0.25]" />
      </motion.div>

      <ParticleCanvas />
      <FloatingDentalIcons />

      <div className="absolute inset-0 z-[2] bg-gradient-to-t from-white via-transparent to-transparent opacity-40" />

      <motion.div
        className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center px-4 py-20 sm:px-6 lg:flex-row lg:items-center lg:gap-12 lg:px-8 lg:py-0"
        style={{ opacity: contentOpacity, y: contentY }}
      >
        <motion.div
          className="flex flex-1 flex-col items-center text-center lg:items-start lg:text-left"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={itemVariants} className="mb-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/80 backdrop-blur-sm border border-blue-200/50 px-4 py-1.5 text-sm font-medium text-blue-600 shadow-sm">
              <Sparkles className="h-4 w-4 text-blue-500" />
              <span>India&apos;s #1 Dental Implant Centre</span>
              <Sparkles className="h-4 w-4 text-blue-500" />
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="mb-2">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
              <AnimatePresence>
                <motion.span
                  className="block"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                >
                  {'Your Smile Deserves'.split(' ').map((word, i) => (
                    <motion.span
                      key={i}
                      variants={wordVariants}
                      className="mr-3 inline-block"
                    >
                      {word}
                    </motion.span>
                  ))}
                </motion.span>
              </AnimatePresence>
            </h1>
          </motion.div>

          <motion.div variants={itemVariants} className="mb-6">
            <h1 className="gradient-text text-5xl font-black tracking-wider sm:text-7xl md:text-8xl lg:text-8xl">
              PERFECTION
            </h1>
          </motion.div>

          <motion.p
            variants={itemVariants}
            className="mb-8 max-w-lg text-base leading-relaxed text-slate-500 sm:text-lg md:text-xl"
          >
            World-class dental implant technology meets compassionate care.{' '}
            <span className="text-blue-600 font-semibold">
              12,000+ successful implants
            </span>{' '}
            and counting.
          </motion.p>

          <motion.div
            variants={itemVariants}
            className="mb-10 flex flex-col gap-4 sm:flex-row"
          >
            <motion.button
              className="group relative inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-blue-500/20 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/30"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                const el = document.getElementById('appointment')
                if (el) el.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              Book Consultation
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </motion.button>

            <motion.button
              className="group inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-8 py-4 text-lg font-semibold text-slate-700 backdrop-blur-sm shadow-sm transition-all duration-300 hover:border-blue-200 hover:bg-white hover:text-blue-600 hover:shadow-md"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                const el = document.getElementById('gallery')
                if (el) el.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              <Star className="h-5 w-5" />
              View Smile Transformations
            </motion.button>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="grid w-full max-w-lg grid-cols-2 gap-4 sm:grid-cols-4"
          >
            {counterData.map((item, i) => (
              <div
                key={i}
                className="flex flex-col items-center rounded-xl bg-white/70 backdrop-blur-sm border border-slate-200/60 px-3 py-4 text-center shadow-sm"
              >
                <span className="gradient-text text-xl font-bold sm:text-2xl">
                  <AnimatedCounter
                    target={item.value}
                    suffix={item.suffix}
                    duration={2.5}
                    delay={1 + item.delay}
                  />
                </span>
                <span className="mt-1 text-xs text-slate-400 sm:text-sm">
                  {item.label}
                </span>
              </div>
            ))}
          </motion.div>
        </motion.div>

        <motion.div
          className="relative mt-16 flex flex-1 items-center justify-center lg:mt-0"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.5, ease: 'easeOut' }}
        >
          <HolographicRing />

          <div className="absolute h-64 w-64 rounded-full bg-[radial-gradient(ellipse,rgba(59,130,246,0.12)_0%,transparent_70%)] md:h-80 md:w-80" />

          <motion.div
            className="relative z-10"
            animate={{ y: [0, -15, 0] }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <div className="relative h-[280px] w-[280px] sm:h-[340px] sm:w-[340px] md:h-[400px] md:w-[400px]">
              <Image
                src="/images/dental-implant-3d.png"
                alt="3D Dental Implant - Advanced implant technology at Infinity India"
                fill
                sizes="(max-width: 640px) 280px, (max-width: 768px) 340px, 400px"
                className="object-contain drop-shadow-[0_0_30px_rgba(59,130,246,0.15)]"
                priority
              />
            </div>
          </motion.div>

          <motion.div
            className="absolute -bottom-4 -right-4 z-20 overflow-hidden rounded-2xl border border-slate-200/60 bg-white/80 backdrop-blur-sm shadow-lg sm:-bottom-2 sm:-right-8"
            initial={{ opacity: 0, x: 40, y: 20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.8, delay: 1.5 }}
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: 1,
              }}
            >
              <div className="relative h-28 w-40 sm:h-36 sm:w-48">
                <Image
                  src="/images/clinic-hero.png"
                  alt="Infinity India Dental Clinic"
                  fill
                  sizes="192px"
                  className="rounded-2xl object-cover"
                />
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-slate-900/60 to-transparent" />
                <div className="absolute bottom-2 left-3">
                  <p className="text-xs font-semibold text-blue-400">
                    Our Clinic
                  </p>
                  <p className="text-[10px] text-white/70">Est. 2012</p>
                </div>
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            className="absolute -top-2 -left-4 z-20 rounded-xl border border-slate-200/60 bg-white/80 backdrop-blur-sm px-4 py-3 shadow-sm sm:-top-4 sm:-left-8"
            initial={{ opacity: 0, x: -40, y: -20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.8, delay: 1.8 }}
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{
                duration: 3.5,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: 0.5,
              }}
            >
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
                  <Sparkles className="h-4 w-4 text-blue-500" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    AI-Powered
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Digital Scanning
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>

      <motion.div
        className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.5 }}
      >
        <motion.div
          className="flex flex-col items-center gap-2"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <span className="text-xs tracking-widest text-slate-300 uppercase">
            Scroll
          </span>
          <ChevronDown className="h-5 w-5 text-blue-400/50" />
        </motion.div>
      </motion.div>

      <div className="absolute bottom-0 left-0 z-[5] h-32 w-full bg-gradient-to-t from-white to-transparent" />
    </section>
  )
}
