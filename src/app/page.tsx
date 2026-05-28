'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

const Navbar = dynamic(() => import('@/components/navbar'), { ssr: false })
const HeroSection = dynamic(() => import('@/components/hero-section'), { ssr: false })
const ServicesSection = dynamic(() => import('@/components/services-section'), { ssr: false })
const AboutSection = dynamic(() => import('@/components/about-section'), { ssr: false })
const DoctorSection = dynamic(() => import('@/components/doctor-section'), { ssr: false })
const TestimonialsSection = dynamic(() => import('@/components/testimonials-section'), { ssr: false })
const GallerySection = dynamic(() => import('@/components/gallery-section'), { ssr: false })
const ContactSection = dynamic(() => import('@/components/contact-section'), { ssr: false })
const AppointmentSection = dynamic(() => import('@/components/appointment-section'), { ssr: false })
const Footer = dynamic(() => import('@/components/footer'), { ssr: false })
const Chatbot = dynamic(() => import('@/components/chatbot'), { ssr: false })

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="w-10 h-10 rounded-full border-[3px] border-blue-200 border-t-blue-600 animate-spin" />
    </div>
  )
}

export default function Home() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  if (!mounted) return <LoadingFallback />

  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <ServicesSection />
        <AboutSection />
        <DoctorSection />
        <TestimonialsSection />
        <GallerySection />
        <ContactSection />
        <AppointmentSection />
      </main>
      <Footer />
      <Chatbot />
    </>
  )
}
