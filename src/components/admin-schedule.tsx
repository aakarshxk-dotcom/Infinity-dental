'use client'

import { useState, useEffect, useMemo } from 'react'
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
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import {
  Clock,
  Save,
  Loader2,
  CheckCircle2,
  XCircle,
  CalendarDays,
} from 'lucide-react'
import { toast } from 'sonner'

interface ScheduleEntry {
  id: string
  dayOfWeek: number
  startTime: string
  endTime: string
  isAvailable: boolean
}

const dayNames = [
  { short: 'Mon', full: 'Monday', index: 1 },
  { short: 'Tue', full: 'Tuesday', index: 2 },
  { short: 'Wed', full: 'Wednesday', index: 3 },
  { short: 'Thu', full: 'Thursday', index: 4 },
  { short: 'Fri', full: 'Friday', index: 5 },
  { short: 'Sat', full: 'Saturday', index: 6 },
  { short: 'Sun', full: 'Sunday', index: 0 },
]

export default function AdminSchedule() {
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [edited, setEdited] = useState(false)

  useEffect(() => {
    fetchSchedule()
  }, [])

  const fetchSchedule = async () => {
    try {
      const res = await fetch('/api/admin/schedule')
      if (res.ok) {
        const result = await res.json()
        const data = result.data || []
        if (data.length > 0) {
          setSchedule(data)
        } else {
          // Default schedule: Mon-Sat 09:00-13:00 and 14:00-19:00, Sunday closed
          const defaults: ScheduleEntry[] = []
          dayNames.forEach((day) => {
            if (day.index === 0) {
              // Sunday - closed
              defaults.push({
                id: `new-${day.index}-0`,
                dayOfWeek: day.index,
                startTime: '10:00',
                endTime: '14:00',
                isAvailable: false,
              })
            } else if (day.index === 6) {
              // Saturday - half day
              defaults.push({
                id: `new-${day.index}-0`,
                dayOfWeek: day.index,
                startTime: '09:00',
                endTime: '14:00',
                isAvailable: true,
              })
            } else {
              // Mon-Fri
              defaults.push({
                id: `new-${day.index}-0`,
                dayOfWeek: day.index,
                startTime: '09:00',
                endTime: '13:00',
                isAvailable: true,
              })
              defaults.push({
                id: `new-${day.index}-1`,
                dayOfWeek: day.index,
                startTime: '14:00',
                endTime: '19:00',
                isAvailable: true,
              })
            }
          })
          setSchedule(defaults)
          setEdited(true)
        }
      }
    } catch {
      toast.error('Failed to fetch schedule')
    } finally {
      setLoading(false)
    }
  }

  // Current status indicator
  const isCurrentlyOpen = useMemo(() => {
    const now = new Date()
    const currentDay = now.getDay() // 0=Sun, 1=Mon...
    const currentHour = now.getHours()
    const currentMinute = now.getMinutes()
    const currentTimeNum = currentHour * 60 + currentMinute

    const todaySlots = schedule.filter((s) => s.dayOfWeek === currentDay)
    return todaySlots.some((slot) => {
      if (!slot.isAvailable) return false
      const [sh, sm] = slot.startTime.split(':').map(Number)
      const [eh, em] = slot.endTime.split(':').map(Number)
      const start = sh * 60 + (sm || 0)
      const end = eh * 60 + (em || 0)
      return currentTimeNum >= start && currentTimeNum <= end
    })
  }, [schedule])

  const getTodaySlots = (dayIndex: number) =>
    schedule.filter((s) => s.dayOfWeek === dayIndex)

  const updateSlot = (
    id: string,
    field: 'startTime' | 'endTime' | 'isAvailable',
    value: string | boolean
  ) => {
    setSchedule((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    )
    setEdited(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      // Validate all time entries
      for (const slot of schedule) {
        const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/
        if (
          !timeRegex.test(slot.startTime) ||
          !timeRegex.test(slot.endTime)
        ) {
          toast.error(
            `Invalid time format for ${dayNames.find((d) => d.index === slot.dayOfWeek)?.full || 'Unknown day'}. Use HH:MM format.`
          )
          setSaving(false)
          return
        }
      }

      const res = await fetch('/api/admin/schedule', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(schedule),
      })
      if (res.ok) {
        const result = await res.json()
        // Refresh with the data from server (has real IDs)
        if (result.data) {
          setSchedule(result.data)
        }
        setEdited(false)
        toast.success('Schedule saved successfully')
        // Re-fetch to get proper IDs
        fetchSchedule()
      } else {
        toast.error('Failed to save schedule')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto" />
          <p className="text-slate-500 mt-3 text-sm">Loading schedule...</p>
        </div>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Doctor&apos;s Schedule
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Configure weekly availability and working hours
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving || !edited}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          Save Changes
        </Button>
      </div>

      {/* Current Status Indicator */}
      <Card
        className={`border-2 ${
          isCurrentlyOpen
            ? 'border-green-200 bg-green-50'
            : 'border-red-200 bg-red-50'
        }`}
      >
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            {isCurrentlyOpen ? (
              <CheckCircle2 className="h-6 w-6 text-green-600 flex-shrink-0" />
            ) : (
              <XCircle className="h-6 w-6 text-red-500 flex-shrink-0" />
            )}
            <div>
              <p
                className={`font-semibold ${
                  isCurrentlyOpen ? 'text-green-800' : 'text-red-800'
                }`}
              >
                Clinic is currently {isCurrentlyOpen ? 'Open' : 'Closed'}
              </p>
              <p
                className={`text-sm ${
                  isCurrentlyOpen ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {isCurrentlyOpen
                  ? 'Patients can book appointments now'
                  : 'Outside working hours'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Unsaved Changes Banner */}
      {edited && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <p className="text-sm text-amber-700">
              You have unsaved changes. Click &quot;Save Changes&quot; to apply.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Weekly Schedule Grid */}
      <div className="space-y-4">
        {dayNames.map((day) => {
          const daySlots = getTodaySlots(day.index)
          const hasAvailable = daySlots.some((s) => s.isAvailable)
          const allUnavailable =
            daySlots.length > 0 && daySlots.every((s) => !s.isAvailable)

          return (
            <Card
              key={day.index}
              className={`bg-white border-slate-200 ${
                allUnavailable ? 'opacity-70' : ''
              } hover:shadow-md transition-shadow`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold ${
                        hasAvailable
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {day.short}
                    </div>
                    <div>
                      <CardTitle className="text-base text-slate-900">
                        {day.full}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {allUnavailable
                          ? 'Closed'
                          : hasAvailable
                            ? 'Open'
                            : 'No slots configured'}
                      </CardDescription>
                    </div>
                    {hasAvailable && (
                      <Badge className="bg-green-100 text-green-700 border-0 text-xs ml-2">
                        Open
                      </Badge>
                    )}
                    {allUnavailable && (
                      <Badge className="bg-red-100 text-red-600 border-0 text-xs ml-2">
                        Closed
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {daySlots.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">
                    No time slots configured
                  </p>
                ) : (
                  <div className="space-y-3">
                    {daySlots.map((slot) => (
                      <div
                        key={slot.id}
                        className={`flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border transition-colors ${
                          slot.isAvailable
                            ? 'bg-white border-slate-200'
                            : 'bg-slate-50 border-slate-100'
                        }`}
                      >
                        {/* Available Toggle */}
                        <div className="flex items-center gap-2 sm:w-32 flex-shrink-0">
                          <Switch
                            checked={slot.isAvailable}
                            onCheckedChange={(v) =>
                              updateSlot(slot.id, 'isAvailable', v)
                            }
                          />
                          <span
                            className={`text-xs font-medium ${
                              slot.isAvailable
                                ? 'text-green-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {slot.isAvailable ? 'Available' : 'Unavailable'}
                          </span>
                        </div>

                        {/* Time Inputs */}
                        <div className="flex items-center gap-2 flex-1">
                          <div className="flex items-center gap-2">
                            <Label className="text-xs text-slate-500 flex-shrink-0">
                              Start
                            </Label>
                            <Input
                              type="text"
                              value={slot.startTime}
                              onChange={(e) =>
                                updateSlot(
                                  slot.id,
                                  'startTime',
                                  e.target.value
                                )
                              }
                              className="w-24 h-9 text-sm bg-white border-slate-200 text-slate-900 font-mono"
                              placeholder="09:00"
                              maxLength={5}
                            />
                          </div>
                          <span className="text-slate-400 text-sm flex-shrink-0">
                            to
                          </span>
                          <div className="flex items-center gap-2">
                            <Label className="text-xs text-slate-500 flex-shrink-0">
                              End
                            </Label>
                            <Input
                              type="text"
                              value={slot.endTime}
                              onChange={(e) =>
                                updateSlot(slot.id, 'endTime', e.target.value)
                              }
                              className="w-24 h-9 text-sm bg-white border-slate-200 text-slate-900 font-mono"
                              placeholder="13:00"
                              maxLength={5}
                            />
                          </div>
                        </div>

                        {/* Status Badge */}
                        <Badge
                          variant="secondary"
                          className={`text-xs flex-shrink-0 self-start sm:self-auto ${
                            slot.isAvailable
                              ? 'bg-green-50 text-green-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <Clock className="h-3 w-3 mr-1" />
                          {slot.startTime} - {slot.endTime}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Save Button (bottom) */}
      {edited && (
        <div className="sticky bottom-4 flex justify-end">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
            size="lg"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>
      )}
    </motion.div>
  )
}
