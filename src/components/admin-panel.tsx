'use client'

import { useEffect, useState, useCallback } from 'react'
import { useTheme } from 'next-themes'
import { useAdminStore } from '@/lib/admin-store'
import { LogoIcon } from '@/components/logo'
import AdminLogin from './admin-login'
import AdminLayout from './admin-layout'

export default function AdminPanel() {
  const isAuthenticated = useAdminStore((s) => s.isAuthenticated)
  const login = useAdminStore((s) => s.login)
  const logout = useAdminStore((s) => s.logout)
  const [checking, setChecking] = useState(true)
  const { setTheme, theme } = useTheme()

  // Force light theme for admin panel - save original theme for restoration
  useEffect(() => {
    if (isAuthenticated || !checking) {
      // Admin panel always uses light theme
      setTheme('light')
    }
  }, [isAuthenticated, checking, setTheme])

  const handleBackToWebsite = useCallback(() => {
    setTheme('light')
    window.history.pushState({}, '', '/')
    window.location.reload()
  }, [setTheme])

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/admin/auth/me')
        if (res.ok) {
          const data = await res.json()
          login(data.user)
        } else {
          logout()
        }
      } catch {
        logout()
      } finally {
        setChecking(false)
      }
    }
    checkAuth()
  }, [login, logout])

  // Listen for "back to website" event
  useEffect(() => {
    window.addEventListener('back-to-website', handleBackToWebsite)
    return () => window.removeEventListener('back-to-website', handleBackToWebsite)
  }, [handleBackToWebsite])

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <LogoIcon size={48} rounded="rounded-xl" />
          <div className="w-8 h-8 rounded-full border-[3px] border-blue-200 border-t-blue-600 animate-spin" />
          <p className="text-sm text-slate-500">Loading admin panel...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen relative bg-gradient-to-br from-slate-50 via-blue-50/30 to-sky-50/20">
        <AdminLogin />
        <button
          onClick={handleBackToWebsite}
          className="fixed bottom-4 right-4 flex items-center gap-2 px-4 py-2 rounded-lg bg-white shadow-lg border border-slate-200 text-sm text-slate-600 hover:text-blue-600 hover:border-blue-300 transition-all z-50"
        >
          ← Back to Website
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative bg-slate-50">
      <AdminLayout />
      <button
        onClick={handleBackToWebsite}
        className="fixed bottom-4 right-4 flex items-center gap-2 px-4 py-2 rounded-lg bg-white shadow-lg border border-slate-200 text-sm text-slate-600 hover:text-blue-600 hover:border-blue-300 transition-all z-50"
      >
        ← Back to Website
      </button>
    </div>
  )
}
