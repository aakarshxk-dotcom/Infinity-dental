'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LogoIcon } from '@/components/logo'
import { useAdminStore, type AdminView } from '@/lib/admin-store'
import { toast } from 'sonner'
import {
  LayoutDashboard, Users, CalendarCheck, Stethoscope, UserCog, Receipt,
  FileText, ImageIcon, BookOpen, Clock, Settings, LogOut, Menu, X, Bell, Search, ChevronDown, Globe, Video,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ScrollArea } from '@/components/ui/scroll-area'

import AdminDashboard from './admin-dashboard'
import AdminPatients from './admin-patients'
import AdminAppointments from './admin-appointments'
import AdminTreatments from './admin-treatments'
import AdminStaff from './admin-staff'
import AdminBilling from './admin-billing'
import AdminContent from './admin-content'
import AdminGallery from './admin-gallery'
import AdminBlog from './admin-blog'
import AdminSchedule from './admin-schedule'
import AdminSettings from './admin-settings'
import AdminCourses from './admin-courses'
import AdminPaymentApprovals from './admin-payment-approvals'
import AdminLivePanel from '@/components/consultation/admin-live-panel'

const navItems: { id: AdminView; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="size-5" /> },
  { id: 'consultation', label: 'Live Consult', icon: <Video className="size-5" /> },
  { id: 'patients', label: 'Patients', icon: <Users className="size-5" /> },
  { id: 'appointments', label: 'Appointments', icon: <CalendarCheck className="size-5" /> },
  { id: 'treatments', label: 'Treatments', icon: <Stethoscope className="size-5" /> },
  { id: 'staff', label: 'Staff', icon: <UserCog className="size-5" /> },
  { id: 'billing', label: 'Billing', icon: <Receipt className="size-5" /> },
  { id: 'content', label: 'Content', icon: <FileText className="size-5" /> },
  { id: 'gallery', label: 'Gallery', icon: <ImageIcon className="size-5" /> },
  { id: 'blog', label: 'Blog', icon: <BookOpen className="size-5" /> },
  { id: 'courses', label: 'Courses', icon: <BookOpen className="size-5" /> },
  { id: 'payments', label: 'Payments', icon: <Receipt className="size-5" /> },
  { id: 'schedule', label: 'Schedule', icon: <Clock className="size-5" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="size-5" /> },
]

export default function AdminLayout() {
  const currentView = useAdminStore((s) => s.currentView)
  const sidebarOpen = useAdminStore((s) => s.sidebarOpen)
  const user = useAdminStore((s) => s.user)
  const setView = useAdminStore((s) => s.setView)
  const toggleSidebar = useAdminStore((s) => s.toggleSidebar)
  const setSidebarOpen = useAdminStore((s) => s.setSidebarOpen)
  const logout = useAdminStore((s) => s.logout)

  const [notifications, setNotifications] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    const checkDesktop = () => {
      const desktop = window.innerWidth >= 1024
      setIsDesktop(desktop)
      if (desktop && !sidebarOpen) setSidebarOpen(true)
    }
    checkDesktop()
    window.addEventListener('resize', checkDesktop)
    return () => window.removeEventListener('resize', checkDesktop)
  }, [sidebarOpen, setSidebarOpen])

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await fetch('/api/admin/notifications?limit=5')
        if (res.ok) {
          const data = await res.json()
          setNotifications(data.data || data.notifications || [])
        }
      } catch { /* ignore */ }
    }
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 60000)
    return () => clearInterval(interval)
  }, [])

  const handleLogout = async () => {
    try { await fetch('/api/admin/auth/logout', { method: 'POST' }) } catch { /* ignore */ }
    logout()
    toast.success('Logged out successfully')
  }

  const handleNavClick = (view: AdminView) => {
    setView(view)
    if (window.innerWidth < 1024) setSidebarOpen(false)
  }

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard': return <AdminDashboard />
      case 'consultation': return <AdminLivePanel />
      case 'patients': return <AdminPatients />
      case 'appointments': return <AdminAppointments />
      case 'treatments': return <AdminTreatments />
      case 'staff': return <AdminStaff />
      case 'billing': return <AdminBilling />
      case 'content': return <AdminContent />
      case 'gallery': return <AdminGallery />
      case 'blog': return <AdminBlog />
      case 'courses': return <AdminCourses />
      case 'payments': return <AdminPaymentApprovals />
      case 'schedule': return <AdminSchedule />
      case 'settings': return <AdminSettings />
      default: return <AdminDashboard />
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={isDesktop ? undefined : { x: -280 }}
            animate={isDesktop ? undefined : { x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed lg:static inset-y-0 left-0 z-40 flex w-[270px] flex-col shrink-0 bg-white border-r border-slate-200"
          >
            <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-100">
              <div className="flex size-10 items-center justify-center rounded-xl overflow-hidden bg-blue-50 shadow-sm">
                <LogoIcon size={36} rounded="rounded-xl" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-sm font-bold tracking-wide truncate text-slate-800">INFINITY INDIA</h2>
                <p className="text-[10px] text-slate-400 tracking-wider uppercase">Admin Panel</p>
              </div>
              <button className="lg:hidden flex items-center justify-center size-8 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors" onClick={toggleSidebar}>
                <X className="size-5" />
              </button>
            </div>

            <ScrollArea className="flex-1 py-4">
              <nav className="space-y-1 px-3">
                {navItems.map((item) => {
                  const isActive = currentView === item.id
                  return (
                    <button key={item.id} onClick={() => handleNavClick(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-blue-500 text-white shadow-md shadow-blue-500/20'
                          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
                      }`}>
                      {item.icon}
                      {item.label}
                    </button>
                  )
                })}
              </nav>
            </ScrollArea>

            <div className="border-t border-slate-100 p-4">
              <div className="flex items-center gap-3">
                <Avatar className="size-9 border border-slate-200">
                  <AvatarFallback className="bg-blue-500 text-white text-xs">
                    {user?.name?.split(' ').map(n => n[0]).join('') || 'AD'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate text-slate-700">{user?.name || 'Admin'}</p>
                  <p className="text-[10px] text-slate-400 truncate">{user?.email || ''}</p>
                </div>
              </div>
              <button onClick={() => window.dispatchEvent(new Event('back-to-website'))}
                className="w-full mt-2 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                <Globe className="size-3.5" />
                Back to Website
              </button>
              <button onClick={handleLogout}
                className="w-full mt-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                <LogOut className="size-3.5" />
                Sign Out
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 px-4 lg:px-6 h-16">
            <button className="flex items-center justify-center size-9 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors" onClick={toggleSidebar}>
              <Menu className="size-5" />
            </button>

            <div className="hidden sm:flex items-center flex-1 max-w-md">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input type="text" placeholder="Search patients, appointments..." value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 h-9 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all" />
              </div>
            </div>

            <div className="flex-1 sm:hidden" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="relative flex items-center justify-center size-9 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-100 transition-colors">
                  <Bell className="size-5" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                      {notifications.length}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 bg-white border-slate-200">
                <div className="px-3 py-2 font-semibold text-sm text-slate-800">Notifications</div>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <div className="px-3 py-4 text-center text-sm text-slate-500">No notifications</div>
                ) : (
                  notifications.slice(0, 5).map((n: any) => (
                    <DropdownMenuItem key={n.id} className="flex-col items-start gap-1 p-3">
                      <span className="font-medium text-sm text-slate-800">{n.title}</span>
                      <span className="text-xs text-slate-500 line-clamp-2">{n.message}</span>
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors">
                  <Avatar className="size-8">
                    <AvatarFallback className="bg-blue-500 text-white text-xs">
                      {user?.name?.split(' ').map((n: string) => n[0]).join('') || 'AD'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline text-sm font-medium text-slate-600">{user?.name || 'Admin'}</span>
                  <ChevronDown className="size-3.5 text-slate-400" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-white border-slate-200">
                <DropdownMenuItem onClick={() => setView('settings')} className="text-slate-600">
                  <Settings className="size-4 mr-2" /> Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600">
                  <LogOut className="size-4 mr-2" /> Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 overflow-auto bg-slate-50">
          <div className="p-4 lg:p-6">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  )
}
