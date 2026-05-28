'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, Phone, UserCircle, Shield, Video, BookOpen, LogOut, LayoutDashboard } from 'lucide-react'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import Logo, { LogoIcon } from '@/components/logo'
import PatientDashboard from '@/components/patient-dashboard'

const navLinks = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Doctor', href: '#doctor' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Contact', href: '#contact' },
]

const logoVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.6, ease: 'easeOut' as const },
  },
}

const navContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.3,
    },
  },
}

const navItemVariants = {
  hidden: { opacity: 0, y: -10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' as const },
  },
}

const mobileMenuVariants = {
  closed: { opacity: 0, x: '100%' },
  open: { opacity: 1, x: 0, transition: { duration: 0.3, ease: 'easeOut' as const } },
}

const mobileItemVariants = {
  closed: { opacity: 0, x: 20 },
  open: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.06, duration: 0.3, ease: 'easeOut' as const },
  }),
}

export default function Navbar() {
  const { data: session, status } = useSession()
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dashboardOpen, setDashboardOpen] = useState(false)

  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 20)

    const sections = navLinks.map((link) => link.href.replace('#', ''))
    for (let i = sections.length - 1; i >= 0; i--) {
      const el = document.getElementById(sections[i])
      if (el) {
        const rect = el.getBoundingClientRect()
        if (rect.top <= 120) {
          setActiveSection(sections[i])
          break
        }
      }
    }
  }, [])

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      handleScroll()
    })
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [handleScroll])

  const scrollToSection = (href: string) => {
    const id = href.replace('#', '')
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    setMobileOpen(false)
  }

  return (
    <motion.header
      initial="hidden"
      animate="visible"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/80 backdrop-blur-xl border-b border-slate-200/50 shadow-sm'
          : 'bg-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo
          size="md"
          variant="full"
          hoverable
          animate
          onClick={() => scrollToSection('#home')}
        />

        <motion.div
          variants={navContainerVariants}
          className="hidden md:flex items-center gap-1"
        >
          {navLinks.map((link) => {
            const sectionId = link.href.replace('#', '')
            const isActive = activeSection === sectionId
            return (
              <motion.button
                key={link.href}
                variants={navItemVariants}
                onClick={() => scrollToSection(link.href)}
                className={`relative px-3 py-2 text-sm font-medium rounded-md transition-colors duration-200 ${
                  isActive
                    ? 'text-blue-600'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-4/5 rounded-full bg-blue-500"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </motion.button>
            )
          })}

          <motion.div variants={navItemVariants} className="flex items-center">
            <Link
              href="/courses"
              className="relative px-3 py-2 text-sm font-medium rounded-md text-slate-500 hover:text-blue-600 transition-colors"
            >
              Courses
            </Link>
            {status === 'authenticated' && session && (
              <Link
                href="/my-courses"
                className="relative px-3 py-2 text-sm font-medium rounded-md text-slate-500 hover:text-blue-600 transition-colors"
              >
                My Courses
              </Link>
            )}
          </motion.div>
        </motion.div>

        <div className="flex items-center gap-2">
          <motion.button
            variants={navItemVariants}
            onClick={() => window.dispatchEvent(new Event('show-consultation'))}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-emerald-600 hover:text-emerald-500 hover:bg-emerald-50 border border-emerald-200 hover:border-emerald-300 transition-all duration-200"
          >
            <Video className="size-4" />
            Live Consult
          </motion.button>

          {status === 'authenticated' && session ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="hidden md:flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all duration-200">
                  <Avatar className="size-7">
                    <AvatarImage src={session.user?.image || ''} />
                    <AvatarFallback className="text-xs bg-blue-100 text-blue-700">
                      {session.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="max-w-[100px] truncate">{session.user?.name || 'User'}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem asChild>
                  <Link href="/dashboard" className="cursor-pointer flex items-center gap-2">
                    <LayoutDashboard className="size-4" />
                    Dashboard
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/my-courses" className="cursor-pointer flex items-center gap-2">
                    <BookOpen className="size-4" />
                    My Courses
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/' })} className="cursor-pointer text-red-600 focus:text-red-700">
                  <LogOut className="size-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-blue-600 hover:bg-blue-50 border border-transparent hover:border-blue-200 transition-all duration-200"
              >
                <UserCircle className="size-4" />
                Login
              </Link>
              <Link
                href="/register"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all duration-200"
              >
                Register
              </Link>
            </>
          )}

          <motion.button
            variants={navItemVariants}
            animate="visible"
            onClick={() => scrollToSection('#contact')}
            className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-600 shadow-sm shadow-blue-500/20 transition-all duration-200 hover:shadow-md hover:shadow-blue-500/30"
          >
            <Phone className="size-3.5" />
            Book Consultation
          </motion.button>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-slate-600 hover:text-blue-600"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="size-5" />
          </Button>
        </div>
      </nav>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="right"
          className="w-[280px] sm:w-[320px] bg-white/95 backdrop-blur-xl border-l border-slate-200"
        >
          <SheetHeader className="border-b border-slate-200 pb-4">
            <SheetTitle className="flex items-center gap-2">
              <LogoIcon size={28} rounded="rounded-md" />
              <span className="gradient-text text-lg font-bold tracking-wider">
                INFINITY INDIA
              </span>
            </SheetTitle>
          </SheetHeader>

          <AnimatePresence>
            {mobileOpen && (
              <motion.div
                variants={mobileMenuVariants}
                initial="closed"
                animate="open"
                className="flex flex-col gap-1 mt-4 px-2"
              >
                {navLinks.map((link, i) => {
                  const sectionId = link.href.replace('#', '')
                  const isActive = activeSection === sectionId
                  return (
                    <motion.button
                      key={link.href}
                      custom={i}
                      variants={mobileItemVariants}
                      initial="closed"
                      animate="open"
                      onClick={() => scrollToSection(link.href)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'text-blue-600 bg-blue-50'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`w-1 h-1 rounded-full ${
                          isActive ? 'bg-blue-500' : 'bg-slate-300'
                        }`}
                      />
                      {link.label}
                    </motion.button>
                  )
                })}

                <motion.button
                  custom={navLinks.length}
                  variants={mobileItemVariants}
                  initial="closed"
                  animate="open"
                  onClick={() => { setMobileOpen(false); window.dispatchEvent(new Event('show-consultation')) }}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium text-emerald-600 hover:text-emerald-500 hover:bg-emerald-50 transition-all duration-200"
                >
                  <Video className="size-4" />
                  Live Consult
                </motion.button>

                <motion.button
                  custom={navLinks.length + 1}
                  variants={mobileItemVariants}
                  initial="closed"
                  animate="open"
                  onClick={() => { setMobileOpen(false); window.dispatchEvent(new Event('show-admin')) }}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200"
                >
                  <Shield className="size-4" />
                  Admin Panel
                </motion.button>

                <motion.div
                  custom={navLinks.length + 1}
                  variants={mobileItemVariants}
                  initial="closed"
                  animate="open"
                >
                  <Link
                    href="/courses"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200"
                  >
                    <BookOpen className="size-4" />
                    Courses
                  </Link>
                </motion.div>

                {status === 'authenticated' && session && (
                  <motion.div
                    custom={navLinks.length + 2}
                    variants={mobileItemVariants}
                    initial="closed"
                    animate="open"
                  >
                    <Link
                      href="/my-courses"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200"
                    >
                      <BookOpen className="size-4" />
                      My Courses
                    </Link>
                  </motion.div>
                )}

                <motion.button
                  custom={navLinks.length + 2}
                  variants={mobileItemVariants}
                  initial="closed"
                  animate="open"
                  onClick={() => { setMobileOpen(false); window.dispatchEvent(new Event('show-patient')) }}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200"
                >
                  <UserCircle className="size-4" />
                  Patient Portal
                </motion.button>

                <div className="mt-2 pt-2 border-t border-slate-200 space-y-1">
                  {status === 'authenticated' && session ? (
                    <>
                      <motion.div custom={0} variants={mobileItemVariants} initial="closed" animate="open">
                        <Link href="/dashboard" onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-blue-600 hover:bg-blue-50 transition-all"
                        >
                          <LayoutDashboard className="size-4" />
                          Dashboard
                        </Link>
                      </motion.div>
                      <motion.div custom={1} variants={mobileItemVariants} initial="closed" animate="open">
                        <button onClick={() => { setMobileOpen(false); signOut({ callbackUrl: '/' }) }}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-all w-full text-left"
                        >
                          <LogOut className="size-4" />
                          Logout
                        </button>
                      </motion.div>
                    </>
                  ) : (
                    <>
                      <motion.div custom={0} variants={mobileItemVariants} initial="closed" animate="open">
                        <Link href="/login" onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all"
                        >
                          <UserCircle className="size-4" />
                          Login
                        </Link>
                      </motion.div>
                      <motion.div custom={1} variants={mobileItemVariants} initial="closed" animate="open">
                        <Link href="/register" onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-all"
                        >
                          <UserCircle className="size-4" />
                          Register
                        </Link>
                      </motion.div>
                    </>
                  )}
                </div>

                <motion.div
                  custom={navLinks.length + 2}
                  variants={mobileItemVariants}
                  initial="closed"
                  animate="open"
                  className="mt-2 pt-2 border-t border-slate-200"
                >
                  <SheetClose asChild>
                    <button
                      onClick={() => scrollToSection('#contact')}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-600 shadow-sm transition-all duration-200"
                    >
                      <Phone className="size-4" />
                      Book Consultation
                    </button>
                  </SheetClose>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </SheetContent>
      </Sheet>

      <PatientDashboard open={dashboardOpen} onOpenChange={setDashboardOpen} />
    </motion.header>
  )
}
