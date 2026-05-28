'use client'

import { useState } from 'react'
import { useMounted } from '@/hooks/use-mounted'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Calendar,
  FileText,
  Activity,
  User,
  Download,
  Upload,
  Clock,
  CheckCircle2,
  ChevronRight,
  X,
  Bell,
  Shield,
  MapPin,
  Plus,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// ===== MOCK DATA =====
const mockAppointments = [
  { id: '1', date: '2025-01-15', time: '10:00 AM', service: 'Dental Implant Consultation', status: 'CONFIRMED' as const, doctor: 'Dr. Abhishek Kumar Dubey' },
  { id: '2', date: '2025-01-20', time: '2:00 PM', service: 'Implant Surgery', status: 'PENDING' as const, doctor: 'Dr. Abhishek Kumar Dubey' },
  { id: '3', date: '2024-12-10', time: '11:00 AM', service: 'Root Canal Treatment', status: 'COMPLETED' as const, doctor: 'Dr. Abhishek Kumar Dubey' },
  { id: '4', date: '2024-11-05', time: '3:00 PM', service: 'Teeth Whitening', status: 'CANCELLED' as const, doctor: 'Dr. Abhishek Kumar Dubey' },
]

const mockReports = [
  { id: '1', date: '2024-12-10', type: 'X-Ray Report', doctor: 'Dr. Abhishek Kumar Dubey' },
  { id: '2', date: '2024-11-15', type: 'Treatment Plan', doctor: 'Dr. Abhishek Kumar Dubey' },
  { id: '3', date: '2024-10-20', type: 'Prescription', doctor: 'Dr. Abhishek Kumar Dubey' },
  { id: '4', date: '2024-09-12', type: 'CBCT Scan Report', doctor: 'Dr. Abhishek Kumar Dubey' },
]

const mockTreatmentPlan = [
  { step: 1, name: 'Initial Consultation', status: 'completed' as const, date: '2024-12-01' },
  { step: 2, name: 'X-Ray & Scan', status: 'completed' as const, date: '2024-12-10' },
  { step: 3, name: 'Implant Surgery', status: 'current' as const, date: '2025-01-20' },
  { step: 4, name: 'Healing Period', status: 'upcoming' as const, date: '2025-02-20' },
  { step: 5, name: 'Crown Placement', status: 'upcoming' as const, date: '2025-03-20' },
  { step: 6, name: 'Final Check-up', status: 'upcoming' as const, date: '2025-04-20' },
]

const mockImplants = [
  { id: '1', location: 'Upper Right Molar', type: 'Titanium Implant', date: '2024-12-10', status: 'Healing', progress: 65 },
  { id: '2', location: 'Lower Left Premolar', type: 'Zirconia Implant', date: '2024-11-20', status: 'Osseointegration', progress: 40 },
]

// ===== STATUS HELPERS =====
const statusConfig = {
  PENDING: { color: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30', dot: 'bg-yellow-400', label: 'Pending' },
  CONFIRMED: { color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', dot: 'bg-emerald-400', label: 'Confirmed' },
  CANCELLED: { color: 'bg-red-500/15 text-red-400 border-red-500/30', dot: 'bg-red-400', label: 'Cancelled' },
  COMPLETED: { color: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30', dot: 'bg-cyan-400', label: 'Completed' },
}

// ===== ANIMATION VARIANTS =====
const dialogVariants = {
  hidden: { opacity: 0, scale: 0.92, y: 30 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.4, 0.25, 1] as [number, number, number, number] },
  },
  exit: {
    opacity: 0,
    scale: 0.92,
    y: 30,
    transition: { duration: 0.25, ease: [0.25, 0.4, 0.25, 1] as [number, number, number, number] },
  },
}

const tabContentVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.4, 0.25, 1] as [number, number, number, number] },
  },
  exit: {
    opacity: 0,
    y: -12,
    transition: { duration: 0.2 },
  },
}

const cardHover = {
  rest: { y: 0, scale: 1 },
  hover: { y: -4, scale: 1.01, transition: { duration: 0.25, ease: 'easeOut' as const } },
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
}

const staggerItem = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.4, 0.25, 1] as [number, number, number, number] } },
}

// ===== SUB-COMPONENTS =====

function StatusBadge({ status }: { status: keyof typeof statusConfig }) {
  const config = statusConfig[status]
  return (
    <Badge
      variant="outline"
      className={`${config.color} border font-medium text-xs px-2.5 py-0.5 rounded-full flex items-center gap-1.5`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </Badge>
  )
}

function AppointmentCard({ appointment, index }: { appointment: typeof mockAppointments[0]; index: number }) {
  const mounted = useMounted()
  const formatDate = (dateStr: string, options: Intl.DateTimeFormatOptions) => {
    if (!mounted) return dateStr
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(dateStr))
  }

  return (
    <motion.div
      variants={staggerItem}
    >
      <motion.div variants={cardHover} initial="rest" whileHover="hover">
        <Card className="glass border-white/[0.06] hover:border-cyan-400/20 transition-colors duration-300 overflow-hidden group cursor-pointer">
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                  <Calendar className="size-5 text-cyan-400" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-foreground truncate">{appointment.service}</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">{appointment.doctor}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="size-3" />
                      {formatDate(appointment.date, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3" />
                      {appointment.time}
                    </span>
                  </div>
                </div>
              </div>
              <StatusBadge status={appointment.status} />
            </div>
            {appointment.status !== 'COMPLETED' && appointment.status !== 'CANCELLED' && (
              <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">Upcoming appointment</span>
                <ChevronRight className="size-4 text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}

function ReportCard({ report, index }: { report: typeof mockReports[0]; index: number }) {
  const mounted = useMounted()
  const formatDate = (dateStr: string, options: Intl.DateTimeFormatOptions) => {
    if (!mounted) return dateStr
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(dateStr))
  }

  return (
    <motion.div variants={staggerItem}>
      <motion.div variants={cardHover} initial="rest" whileHover="hover">
        <Card className="glass border-white/[0.06] hover:border-cyan-400/20 transition-colors duration-300 overflow-hidden group cursor-pointer">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <FileText className="size-5 text-blue-400" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-foreground truncate">{report.type}</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">{report.doctor}</p>
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1">
                    <Calendar className="size-3" />
                    {formatDate(report.date, { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 gap-1.5 text-xs flex-shrink-0"
              >
                <Download className="size-3.5" />
                <span className="hidden sm:inline">Download</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}

function TreatmentTimeline() {
  const mounted = useMounted()
  const formatDate = (dateStr: string, options: Intl.DateTimeFormatOptions) => {
    if (!mounted) return dateStr
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(dateStr))
  }

  const completedSteps = mockTreatmentPlan.filter((s) => s.status === 'completed').length
  const totalSteps = mockTreatmentPlan.length
  const progressPercent = Math.round((completedSteps / totalSteps) * 100)
  const currentStep = mockTreatmentPlan.find((s) => s.status === 'current')

  return (
    <div className="space-y-5">
      {/* Progress Overview */}
      <div className="glass rounded-xl p-4 border-glow-cyan">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-sm font-semibold text-foreground">Treatment Progress</h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              {completedSteps} of {totalSteps} steps completed
            </p>
          </div>
          <div className="gradient-text-cyan text-2xl font-bold">{progressPercent}%</div>
        </div>
        <Progress value={progressPercent} className="h-2.5 bg-white/[0.06] [&>div]:bg-gradient-to-r [&>div]:from-cyan-400 [&>div]:to-blue-500" />
      </div>

      {/* Next Appointment Info */}
      {currentStep && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="glass rounded-xl p-4 border border-cyan-400/20"
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">Next Step</span>
          </div>
          <h4 className="text-base font-semibold text-foreground">{currentStep.name}</h4>
          <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground">
            <Calendar className="size-3" />
            {formatDate(currentStep.date, { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </motion.div>
      )}

      {/* Timeline */}
      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-[18px] top-2 bottom-2 w-px bg-gradient-to-b from-cyan-400 via-blue-500/40 to-white/[0.06]" />

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-1"
        >
          {mockTreatmentPlan.map((step) => (
            <motion.div key={step.step} variants={staggerItem} className="flex items-start gap-3 relative">
              {/* Status Dot */}
              <div className="relative z-10 flex-shrink-0 mt-1">
                {step.status === 'completed' ? (
                  <div className="w-[38px] h-[38px] rounded-full bg-cyan-500/20 border-2 border-cyan-400 flex items-center justify-center glow-cyan">
                    <CheckCircle2 className="size-4 text-cyan-400" />
                  </div>
                ) : step.status === 'current' ? (
                  <div className="w-[38px] h-[38px] rounded-full bg-cyan-500/10 border-2 border-cyan-400/60 flex items-center justify-center pulse-glow">
                    <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
                  </div>
                ) : (
                  <div className="w-[38px] h-[38px] rounded-full bg-white/[0.03] border-2 border-white/[0.12] flex items-center justify-center">
                    <span className="text-xs text-muted-foreground font-medium">{step.step}</span>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className={`flex-1 pb-3 ${step.status === 'upcoming' ? 'opacity-50' : ''}`}>
                <div className="flex items-center justify-between">
                  <h5 className={`text-sm font-medium ${step.status === 'completed' || step.status === 'current' ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {step.name}
                  </h5>
                  <span className="text-[11px] text-muted-foreground">
                    {formatDate(step.date, { day: 'numeric', month: 'short' })}
                  </span>
                </div>
                {step.status === 'completed' && (
                  <span className="text-[11px] text-cyan-400/80 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 className="size-3" /> Completed
                  </span>
                )}
                {step.status === 'current' && (
                  <span className="text-[11px] text-cyan-400 flex items-center gap-1 mt-0.5">
                    <Activity className="size-3" /> In Progress
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}

function ProfileTab() {
  const mounted = useMounted()
  const formatDate = (dateStr: string, options: Intl.DateTimeFormatOptions) => {
    if (!mounted) return dateStr
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(dateStr))
  }

  const [profile, setProfile] = useState({
    name: 'Rahul Sharma',
    email: 'rahul.sharma@email.com',
    phone: '+91 98765 43210',
    age: '35',
    gender: 'male',
  })
  const [notifications, setNotifications] = useState({
    appointmentReminders: true,
    reportReady: true,
    treatmentUpdates: true,
    promotional: false,
  })

  return (
    <div className="space-y-6">
      {/* Profile Form */}
      <div className="glass rounded-xl p-5">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-lg font-bold text-[#0A0F1C]">
            {profile.name.charAt(0)}
          </div>
          <div>
            <h4 className="text-sm font-semibold text-foreground">{profile.name}</h4>
            <p className="text-xs text-muted-foreground">Patient ID: INF-2024-0847</p>
          </div>
        </div>

        <Separator className="bg-white/[0.06] mb-5" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="profile-name" className="text-xs text-muted-foreground">Full Name</Label>
            <Input
              id="profile-name"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="bg-white/[0.03] border-white/[0.08] focus:border-cyan-400/40 focus:ring-cyan-400/20 text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-email" className="text-xs text-muted-foreground">Email Address</Label>
            <Input
              id="profile-email"
              type="email"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="bg-white/[0.03] border-white/[0.08] focus:border-cyan-400/40 focus:ring-cyan-400/20 text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-phone" className="text-xs text-muted-foreground">Phone Number</Label>
            <Input
              id="profile-phone"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="bg-white/[0.03] border-white/[0.08] focus:border-cyan-400/40 focus:ring-cyan-400/20 text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-age" className="text-xs text-muted-foreground">Age</Label>
            <Input
              id="profile-age"
              type="number"
              value={profile.age}
              onChange={(e) => setProfile({ ...profile, age: e.target.value })}
              className="bg-white/[0.03] border-white/[0.08] focus:border-cyan-400/40 focus:ring-cyan-400/20 text-sm"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="profile-gender" className="text-xs text-muted-foreground">Gender</Label>
            <Select value={profile.gender} onValueChange={(v) => setProfile({ ...profile, gender: v })}>
              <SelectTrigger className="bg-white/[0.03] border-white/[0.08] focus:border-cyan-400/40 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#0d1220] border-white/[0.08]">
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <Button
            className="bg-gradient-to-r from-cyan-400 to-blue-500 text-[#0A0F1C] font-semibold hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] transition-shadow duration-300"
            size="sm"
          >
            Save Changes
          </Button>
        </div>
      </div>

      {/* My Implants */}
      <div className="glass rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Shield className="size-4 text-cyan-400" />
            My Implants
          </h4>
          <Badge variant="outline" className="text-cyan-400 border-cyan-400/30 text-[11px]">
            {mockImplants.length} Active
          </Badge>
        </div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {mockImplants.map((implant) => (
            <motion.div key={implant.id} variants={staggerItem}>
              <motion.div variants={cardHover} initial="rest" whileHover="hover">
                <Card className="glass border-white/[0.06] hover:border-cyan-400/20 transition-colors duration-300">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <h5 className="text-sm font-semibold text-foreground">{implant.location}</h5>
                        <p className="text-xs text-muted-foreground mt-0.5">{implant.type}</p>
                      </div>
                      <Badge variant="outline" className="text-cyan-400 border-cyan-400/20 text-[11px] bg-cyan-500/10">
                        {implant.status}
                      </Badge>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Healing Progress</span>
                        <span className="text-cyan-400 font-medium">{implant.progress}%</span>
                      </div>
                      <Progress value={implant.progress} className="h-1.5 bg-white/[0.06] [&>div]:bg-gradient-to-r [&>div]:from-cyan-400 [&>div]:to-blue-500" />
                    </div>
                    <div className="flex items-center gap-1.5 mt-2 text-[11px] text-muted-foreground">
                      <Calendar className="size-3" />
                      Placed on {formatDate(implant.date, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Notification Preferences */}
      <div className="glass rounded-xl p-5">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-4">
          <Bell className="size-4 text-cyan-400" />
          Notification Preferences
        </h4>
        <div className="space-y-4">
          {[
            { key: 'appointmentReminders' as const, label: 'Appointment Reminders', desc: 'Get notified about upcoming appointments' },
            { key: 'reportReady' as const, label: 'Report Ready', desc: 'Alert when reports are available' },
            { key: 'treatmentUpdates' as const, label: 'Treatment Updates', desc: 'Progress on your treatment plan' },
            { key: 'promotional' as const, label: 'Promotional Offers', desc: 'Special deals and offers' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm text-foreground">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
              <Switch
                checked={notifications[item.key]}
                onCheckedChange={(checked) => setNotifications({ ...notifications, [item.key]: checked })}
                className="data-[state=checked]:bg-cyan-500"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ===== MAIN COMPONENT =====
interface PatientDashboardProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function PatientDashboard({ open, onOpenChange }: PatientDashboardProps) {
  const [activeTab, setActiveTab] = useState('appointments')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="fixed inset-0 top-0 left-0 right-0 bottom-0 translate-x-0 translate-y-0 max-w-none w-full h-full rounded-none border-0 p-0 bg-[#060A14]/98 backdrop-blur-xl overflow-hidden sm:rounded-none"
      >
        <AnimatePresence mode="wait">
          {open && (
            <motion.div
              key="patient-dashboard"
              variants={dialogVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="h-full flex flex-col"
            >
              {/* Header */}
              <div className="flex-shrink-0 flex items-center justify-between px-4 sm:px-6 py-4 border-b border-white/[0.06]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
                    <Activity className="size-5 text-[#0A0F1C]" />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-bold gradient-text">
                      Patient Dashboard
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                      Welcome back, Rahul
                    </DialogDescription>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onOpenChange(false)}
                  className="text-muted-foreground hover:text-foreground hover:bg-white/[0.06] rounded-full w-9 h-9"
                >
                  <X className="size-5" />
                  <span className="sr-only">Close</span>
                </Button>
              </div>

              {/* Tabs */}
              <div className="flex-1 overflow-hidden">
                <Tabs
                  value={activeTab}
                  onValueChange={setActiveTab}
                  className="h-full flex flex-col"
                >
                  {/* Tab List */}
                  <div className="flex-shrink-0 px-4 sm:px-6 pt-4">
                    <TabsList className="bg-white/[0.04] border border-white/[0.06] w-full sm:w-auto rounded-xl p-1 h-auto">
                      <TabsTrigger
                        value="appointments"
                        className="gap-1.5 rounded-lg text-xs sm:text-sm data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-400 data-[state=active]:border-cyan-400/20 data-[state=active]:border data-[state=active]:glow-cyan px-3 py-2 transition-all duration-300"
                      >
                        <Calendar className="size-3.5 sm:size-4" />
                        Appointments
                      </TabsTrigger>
                      <TabsTrigger
                        value="reports"
                        className="gap-1.5 rounded-lg text-xs sm:text-sm data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-400 data-[state=active]:border-cyan-400/20 data-[state=active]:border data-[state=active]:glow-cyan px-3 py-2 transition-all duration-300"
                      >
                        <FileText className="size-3.5 sm:size-4" />
                        Reports
                      </TabsTrigger>
                      <TabsTrigger
                        value="treatment"
                        className="gap-1.5 rounded-lg text-xs sm:text-sm data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-400 data-[state=active]:border-cyan-400/20 data-[state=active]:border data-[state=active]:glow-cyan px-3 py-2 transition-all duration-300"
                      >
                        <Activity className="size-3.5 sm:size-4" />
                        Treatment Plan
                      </TabsTrigger>
                      <TabsTrigger
                        value="profile"
                        className="gap-1.5 rounded-lg text-xs sm:text-sm data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-400 data-[state=active]:border-cyan-400/20 data-[state=active]:border data-[state=active]:glow-cyan px-3 py-2 transition-all duration-300"
                      >
                        <User className="size-3.5 sm:size-4" />
                        Profile
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  {/* Tab Content */}
                  <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
                    <AnimatePresence mode="wait">
                      {/* APPOINTMENTS TAB */}
                      {activeTab === 'appointments' && (
                        <motion.div
                          key="appointments"
                          variants={tabContentVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="space-y-4 max-w-3xl mx-auto"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-foreground">
                              Your Appointments
                            </h3>
                            <Button
                              size="sm"
                              className="bg-gradient-to-r from-cyan-400 to-blue-500 text-[#0A0F1C] font-semibold hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] transition-shadow duration-300 gap-1.5 text-xs"
                            >
                              <Plus className="size-3.5" />
                              Book New
                            </Button>
                          </div>

                          <motion.div
                            variants={staggerContainer}
                            initial="hidden"
                            animate="visible"
                            className="space-y-3"
                          >
                            {mockAppointments.map((apt, i) => (
                              <AppointmentCard key={apt.id} appointment={apt} index={i} />
                            ))}
                          </motion.div>

                          <div className="text-center pt-2">
                            <p className="text-xs text-muted-foreground">
                              Showing {mockAppointments.length} appointments
                            </p>
                          </div>
                        </motion.div>
                      )}

                      {/* REPORTS TAB */}
                      {activeTab === 'reports' && (
                        <motion.div
                          key="reports"
                          variants={tabContentVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="space-y-4 max-w-3xl mx-auto"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-foreground">
                              Reports & Prescriptions
                            </h3>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-cyan-400/30 text-cyan-400 hover:bg-cyan-500/10 gap-1.5 text-xs"
                            >
                              <Upload className="size-3.5" />
                              Upload Report
                            </Button>
                          </div>

                          <motion.div
                            variants={staggerContainer}
                            initial="hidden"
                            animate="visible"
                            className="space-y-3"
                          >
                            {mockReports.map((report, i) => (
                              <ReportCard key={report.id} report={report} index={i} />
                            ))}
                          </motion.div>

                          <div className="text-center pt-2">
                            <p className="text-xs text-muted-foreground">
                              Showing {mockReports.length} reports
                            </p>
                          </div>
                        </motion.div>
                      )}

                      {/* TREATMENT PLAN TAB */}
                      {activeTab === 'treatment' && (
                        <motion.div
                          key="treatment"
                          variants={tabContentVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="max-w-3xl mx-auto"
                        >
                          <h3 className="text-sm font-semibold text-foreground mb-4">
                            Your Treatment Plan
                          </h3>
                          <TreatmentTimeline />
                        </motion.div>
                      )}

                      {/* PROFILE TAB */}
                      {activeTab === 'profile' && (
                        <motion.div
                          key="profile"
                          variants={tabContentVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="max-w-3xl mx-auto"
                        >
                          <ProfileTab />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </Tabs>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  )
}
