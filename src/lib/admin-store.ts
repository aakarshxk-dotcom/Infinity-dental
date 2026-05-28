import { create } from 'zustand'

export interface AdminUser {
  id: string
  name: string
  email: string
  role: string
  avatar?: string | null
  isActive: boolean
}

export type AdminView =
  | 'dashboard'
  | 'patients'
  | 'appointments'
  | 'treatments'
  | 'staff'
  | 'billing'
  | 'content'
  | 'gallery'
  | 'blog'
  | 'schedule'
  | 'settings'
  | 'consultation'
  | 'courses'
  | 'payments'

interface AdminState {
  isAuthenticated: boolean
  user: AdminUser | null
  currentView: AdminView
  sidebarOpen: boolean
  login: (user: AdminUser) => void
  logout: () => void
  setView: (view: AdminView) => void
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
}

export const useAdminStore = create<AdminState>((set) => ({
  isAuthenticated: false,
  user: null,
  currentView: 'dashboard',
  sidebarOpen: true,
  login: (user) => set({ isAuthenticated: true, user }),
  logout: () => set({ isAuthenticated: false, user: null, currentView: 'dashboard' }),
  setView: (view) => set({ currentView: view }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}))
