'use client'

import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileText,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  User,
  Pill,
  Stethoscope,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useConsultationStore } from '@/lib/consultation-store'
import { consultationFetch } from '@/lib/consultation-api'

interface MedicineItem {
  id: string
  name: string
  dosage: string
  frequency: string
  duration: string
}

interface PreviousReport {
  id: string
  patientName: string
  diagnosis: string
  prescription: string | null
  notes: string | null
  reportType: string
  createdAt: string
}

interface AdminMedicalReportProps {
  sessionId: string
  participants: { userId: string; name: string }[]
}

export default function AdminMedicalReport({
  sessionId,
  participants,
}: AdminMedicalReportProps) {
  const [selectedPatientId, setSelectedPatientId] = useState('')
  const [diagnosis, setDiagnosis] = useState('')
  const [notes, setNotes] = useState('')
  const [reportType, setReportType] = useState('consultation')
  const [medicines, setMedicines] = useState<MedicineItem[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [previousReports, setPreviousReports] = useState<PreviousReport[]>([])
  const [isLoadingReports, setIsLoadingReports] = useState(false)
  const [showPreviousReports, setShowPreviousReports] = useState(false)

  const { consultationUser } = useConsultationStore()

  // Add medicine row
  const addMedicine = useCallback(() => {
    setMedicines((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: '',
        dosage: '',
        frequency: '',
        duration: '',
      },
    ])
  }, [])

  // Remove medicine row
  const removeMedicine = useCallback((id: string) => {
    setMedicines((prev) => prev.filter((m) => m.id !== id))
  }, [])

  // Update medicine field
  const updateMedicine = useCallback(
    (id: string, field: keyof MedicineItem, value: string) => {
      setMedicines((prev) =>
        prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
      )
    },
    []
  )

  // Fetch previous reports for selected patient
  const fetchPreviousReports = useCallback(async (userId: string) => {
    setIsLoadingReports(true)
    try {
      const res = await consultationFetch(
        `/api/consultation/reports?userId=${userId}&sessionId=${sessionId}`
      )
      if (res.ok) {
        const json = await res.json()
        if (json.success) {
          setPreviousReports(json.data)
        }
      }
    } catch {
      // Silent fail
    } finally {
      setIsLoadingReports(false)
    }
  }, [sessionId])

  // When patient selection changes
  useEffect(() => {
    if (selectedPatientId) {
      fetchPreviousReports(selectedPatientId)
    } else {
      setPreviousReports([])
    }
  }, [selectedPatientId, fetchPreviousReports])

  // Save report
  const handleSave = useCallback(async () => {
    if (!selectedPatientId || !diagnosis.trim()) {
      setError('Please select a patient and enter a diagnosis')
      return
    }

    setIsSaving(true)
    setError(null)
    setSaveSuccess(false)

    try {
      const selectedPatient = participants.find(
        (p) => p.userId === selectedPatientId
      )

      // Build prescription JSON from medicines
      const validMedicines = medicines.filter((m) => m.name.trim())
      const prescriptionStr =
        validMedicines.length > 0 ? JSON.stringify(validMedicines) : null

      const res = await consultationFetch('/api/consultation/reports', {
        method: 'POST',
        body: JSON.stringify({
          sessionId,
          userId: selectedPatientId,
          patientName: selectedPatient?.name || 'Unknown',
          diagnosis: diagnosis.trim(),
          prescription: prescriptionStr,
          notes: notes.trim() || undefined,
          reportType,
        }),
      })

      if (!res.ok) {
        const json = await res.json()
        throw new Error(json.error || 'Failed to save report')
      }

      setSaveSuccess(true)
      // Reset form
      setDiagnosis('')
      setNotes('')
      setMedicines([])
      setReportType('consultation')

      // Refresh previous reports
      fetchPreviousReports(selectedPatientId)

      // Clear success after 3 seconds
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save report')
    } finally {
      setIsSaving(false)
    }
  }, [
    selectedPatientId,
    diagnosis,
    notes,
    reportType,
    medicines,
    sessionId,
    participants,
    fetchPreviousReports,
  ])

  const reportTypeOptions = [
    { value: 'consultation', label: 'Consultation', icon: Stethoscope },
    { value: 'prescription', label: 'Prescription', icon: Pill },
    { value: 'lab_report', label: 'Lab Report', icon: FlaskConical },
  ]

  const selectedPatient = participants.find(
    (p) => p.userId === selectedPatientId
  )

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-blue-500" />
          <h3 className="font-semibold text-sm">Medical Report</h3>
        </div>
        {saveSuccess && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <Badge className="bg-green-500 text-white">
              <CheckCircle2 className="h-3 w-3 mr-1" /> Saved
            </Badge>
          </motion.div>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {/* ── Success Banner ─────────────────────────────────────────────── */}
          <AnimatePresence>
            {saveSuccess && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <Card className="border-green-200 bg-green-50">
                  <CardContent className="p-3 flex items-center gap-2 text-green-700 text-sm">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Medical report saved successfully!</span>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Error Banner ───────────────────────────────────────────────── */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 text-red-700 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 ml-auto"
                onClick={() => setError(null)}
              >
                ×
              </Button>
            </div>
          )}

          {/* ── Select Patient ─────────────────────────────────────────────── */}
          <div>
            <Label className="text-sm font-medium mb-1.5 block">Patient *</Label>
            <Select value={selectedPatientId} onValueChange={setSelectedPatientId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a patient..." />
              </SelectTrigger>
              <SelectContent>
                {participants.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-slate-500">
                    No participants available
                  </div>
                ) : (
                  participants.map((p) => (
                    <SelectItem key={p.userId} value={p.userId}>
                      <div className="flex items-center gap-2">
                        <User className="h-3.5 w-3.5" />
                        {p.name}
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* ── Report Type ────────────────────────────────────────────────── */}
          <div>
            <Label className="text-sm font-medium mb-1.5 block">Report Type</Label>
            <div className="grid grid-cols-3 gap-2">
              {reportTypeOptions.map((opt) => {
                const Icon = opt.icon
                const isSelected = reportType === opt.value
                return (
                  <button
                    key={opt.value}
                    className={`flex flex-col items-center gap-1 p-2.5 rounded-lg border text-xs transition-colors ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                    onClick={() => setReportType(opt.value)}
                  >
                    <Icon className="h-4 w-4" />
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* ── Diagnosis ──────────────────────────────────────────────────── */}
          <div>
            <Label className="text-sm font-medium mb-1.5 block">Diagnosis *</Label>
            <Textarea
              placeholder="Enter diagnosis details..."
              className="min-h-[80px] text-sm"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
            />
          </div>

          {/* ── Prescription / Medicines ───────────────────────────────────── */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-medium flex items-center gap-1.5">
                <Pill className="h-3.5 w-3.5" />
                Prescription
              </Label>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={addMedicine}
              >
                <Plus className="h-3 w-3 mr-1" /> Add Medicine
              </Button>
            </div>

            <AnimatePresence>
              {medicines.length > 0 && (
                <div className="space-y-2">
                  {medicines.map((med, idx) => (
                    <motion.div
                      key={med.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border rounded-lg p-2.5 bg-slate-50"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-slate-500">
                          Medicine #{idx + 1}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 text-red-400 hover:text-red-600"
                          onClick={() => removeMedicine(med.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Medicine name"
                          className="text-xs h-8"
                          value={med.name}
                          onChange={(e) =>
                            updateMedicine(med.id, 'name', e.target.value)
                          }
                        />
                        <Input
                          placeholder="Dosage (e.g., 500mg)"
                          className="text-xs h-8"
                          value={med.dosage}
                          onChange={(e) =>
                            updateMedicine(med.id, 'dosage', e.target.value)
                          }
                        />
                        <Input
                          placeholder="Frequency (e.g., 2x daily)"
                          className="text-xs h-8"
                          value={med.frequency}
                          onChange={(e) =>
                            updateMedicine(med.id, 'frequency', e.target.value)
                          }
                        />
                        <Input
                          placeholder="Duration (e.g., 7 days)"
                          className="text-xs h-8"
                          value={med.duration}
                          onChange={(e) =>
                            updateMedicine(med.id, 'duration', e.target.value)
                          }
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>

            {medicines.length === 0 && (
              <p className="text-xs text-slate-400 py-2">
                No medicines added. Click &quot;Add Medicine&quot; to start.
              </p>
            )}
          </div>

          {/* ── Notes ──────────────────────────────────────────────────────── */}
          <div>
            <Label className="text-sm font-medium mb-1.5 block">Additional Notes</Label>
            <Textarea
              placeholder="Any additional notes or instructions..."
              className="min-h-[60px] text-sm"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* ── Save Button ────────────────────────────────────────────────── */}
          <Button
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            onClick={handleSave}
            disabled={isSaving || !selectedPatientId || !diagnosis.trim()}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" /> Save Report
              </>
            )}
          </Button>

          {/* ── Previous Reports ───────────────────────────────────────────── */}
          {selectedPatientId && (
            <div className="pt-2">
              <button
                className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-800 w-full"
                onClick={() => setShowPreviousReports(!showPreviousReports)}
              >
                {showPreviousReports ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
                Previous Reports ({previousReports.length})
              </button>

              <AnimatePresence>
                {showPreviousReports && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 space-y-2">
                      {isLoadingReports ? (
                        <div className="flex items-center justify-center py-4">
                          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                        </div>
                      ) : previousReports.length === 0 ? (
                        <p className="text-xs text-slate-400 py-2">
                          No previous reports for this patient.
                        </p>
                      ) : (
                        previousReports.map((report) => (
                          <Card
                            key={report.id}
                            className="border-slate-200"
                          >
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between mb-1.5">
                                <Badge variant="outline" className="text-[10px]">
                                  {reportTypeOptions.find(
                                    (o) => o.value === report.reportType
                                  )?.label || report.reportType}
                                </Badge>
                                <span className="text-[10px] text-slate-400">
                                  {new Date(report.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-xs text-slate-700 font-medium">
                                {report.diagnosis}
                              </p>
                              {report.prescription && (
                                <p className="text-[11px] text-slate-500 mt-1">
                                  💊 Prescription available
                                </p>
                              )}
                              {report.notes && (
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  📝 {report.notes}
                                </p>
                              )}
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
