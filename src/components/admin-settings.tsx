'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Shield,
  Save,
  Loader2,
  User,
  Mail,
  Lock,
  Building2,
  Phone,
  MapPin,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAdminStore } from '@/lib/admin-store'

export default function AdminSettings() {
  const { user } = useAdminStore()
  const [saving, setSaving] = useState(false)
  const [showResetDialog, setShowResetDialog] = useState(false)
  const [resetting, setResetting] = useState(false)

  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || 'admin',
  })

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const handleProfileSave = async () => {
    if (!profileData.name.trim()) {
      toast.error('Name is required')
      return
    }
    setSaving(true)
    // Simulate save - no API in this version
    await new Promise((resolve) => setTimeout(resolve, 500))
    toast.success('Settings saved')
    setSaving(false)
  }

  const handlePasswordChange = async () => {
    if (!passwordData.currentPassword) {
      toast.error('Current password is required')
      return
    }
    if (!passwordData.newPassword) {
      toast.error('New password is required')
      return
    }
    if (passwordData.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }
    setSaving(true)
    // Simulate save - no API in this version
    await new Promise((resolve) => setTimeout(resolve, 500))
    toast.success('Password changed successfully')
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    })
    setSaving(false)
  }

  const handleResetData = async () => {
    setResetting(true)
    try {
      const res = await fetch('/api/admin/seed')
      if (res.ok) {
        toast.success('Database reseeded successfully')
      } else {
        toast.error('Failed to reseed database')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setResetting(false)
      setShowResetDialog(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-2xl"
    >
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 text-sm mt-1">
          Manage your account and clinic preferences
        </p>
      </div>

      {/* Profile Settings Card */}
      <Card className="bg-white border-slate-200">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <User className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <CardTitle className="text-lg text-slate-900">
                Profile Settings
              </CardTitle>
              <CardDescription>Update your personal information</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="settings-name" className="text-slate-700">
              Name
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                id="settings-name"
                value={profileData.name}
                onChange={(e) =>
                  setProfileData({ ...profileData, name: e.target.value })
                }
                placeholder="Your name"
                className="pl-10 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Email - Read Only */}
          <div className="space-y-2">
            <Label htmlFor="settings-email" className="text-slate-700">
              Email{' '}
              <span className="text-xs text-slate-400 font-normal">
                (read-only)
              </span>
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                id="settings-email"
                type="email"
                value={profileData.email}
                readOnly
                className="pl-10 border-slate-200 bg-slate-50 text-slate-500"
              />
            </div>
          </div>

          {/* Role - Display */}
          <div className="space-y-2">
            <Label htmlFor="settings-role" className="text-slate-700">
              Role
            </Label>
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                id="settings-role"
                value={profileData.role}
                readOnly
                className="pl-10 border-slate-200 bg-slate-50 text-slate-500 capitalize"
              />
            </div>
          </div>

          <Separator className="bg-slate-200" />

          {/* Change Password Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-slate-600" />
              <h3 className="font-semibold text-slate-800 text-sm">
                Change Password
              </h3>
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label
                  htmlFor="settings-current-pw"
                  className="text-slate-700 text-sm"
                >
                  Current Password
                </Label>
                <Input
                  id="settings-current-pw"
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      currentPassword: e.target.value,
                    })
                  }
                  placeholder="Enter current password"
                  className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label
                    htmlFor="settings-new-pw"
                    className="text-slate-700 text-sm"
                  >
                    New Password
                  </Label>
                  <Input
                    id="settings-new-pw"
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(e) =>
                      setPasswordData({
                        ...passwordData,
                        newPassword: e.target.value,
                      })
                    }
                    placeholder="Enter new password"
                    className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="settings-confirm-pw"
                    className="text-slate-700 text-sm"
                  >
                    Confirm Password
                  </Label>
                  <Input
                    id="settings-confirm-pw"
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={(e) =>
                      setPasswordData({
                        ...passwordData,
                        confirmPassword: e.target.value,
                      })
                    }
                    placeholder="Confirm new password"
                    className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>
          </div>

          <Button
            onClick={handleProfileSave}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Settings
          </Button>
        </CardContent>
      </Card>

      {/* Clinic Info Card (Display Only) */}
      <Card className="bg-white border-slate-200">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
              <Building2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <CardTitle className="text-lg text-slate-900">
                Clinic Information
              </CardTitle>
              <CardDescription>
                Current clinic details (read-only)
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4">
            {/* Clinic Name */}
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
              <Building2 className="h-5 w-5 text-slate-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                  Clinic Name
                </p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">
                  Infinity India Dental Clinic
                </p>
              </div>
            </div>

            {/* Address */}
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
              <MapPin className="h-5 w-5 text-slate-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                  Address
                </p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">
                  2nd Floor, Satya Sai Square, Vijay Nagar, Indore, MP - 452010
                </p>
              </div>
            </div>

            {/* Phone */}
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
              <Phone className="h-5 w-5 text-slate-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                  Phone
                </p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">
                  +91-9425006161
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone Card */}
      <Card className="border-red-200">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4 text-red-600" />
            </div>
            <div>
              <CardTitle className="text-lg text-red-800">
                Danger Zone
              </CardTitle>
              <CardDescription className="text-red-600">
                Irreversible actions — proceed with caution
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-red-50 rounded-lg border border-red-100">
            <div>
              <h4 className="font-semibold text-red-800 text-sm">
                Reset Database
              </h4>
              <p className="text-xs text-red-600 mt-1">
                Re-seed the database with default data. This will add sample
                data but won&apos;t delete existing records.
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={() => setShowResetDialog(true)}
              className="flex-shrink-0"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset Data
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Reset Confirmation Dialog */}
      <AlertDialog
        open={showResetDialog}
        onOpenChange={setShowResetDialog}
      >
        <AlertDialogContent className="bg-white border-slate-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-slate-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Reset Database
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-600">
              This will re-seed the database with default sample data. Existing
              records that already exist will be skipped. Are you sure you want
              to proceed?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white border-slate-200 text-slate-900 placeholder:text-slate-400">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleResetData}
              disabled={resetting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {resetting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Reset Database
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  )
}
