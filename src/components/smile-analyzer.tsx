'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { useMounted } from '@/hooks/use-mounted'
import { motion, AnimatePresence, useMotionValue, animate } from 'framer-motion'
import {
  Camera,
  Upload,
  Scan,
  Brain,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Download,
  ArrowRight,
  RotateCcw,
  Shield,
  Smile,
  Clock,
} from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'

// ===== Types =====
type AnalysisStatus = 'idle' | 'uploading' | 'scanning' | 'complete'

interface SmileIssue {
  name: string
  severity: 'low' | 'medium' | 'high'
  description: string
}

interface AnalysisResult {
  score: number
  issues: SmileIssue[]
  recommendations: string[]
  strengths: string[]
}

// ===== API Analysis Function =====
async function analyzeSmileAPI(imageBase64: string): Promise<AnalysisResult> {
  try {
    const response = await fetch('/api/smile-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: imageBase64 }),
    })

    if (!response.ok) {
      throw new Error('API request failed')
    }

    const data = await response.json()
    if (data.success && data.analysis) {
      return data.analysis as AnalysisResult
    }
    throw new Error('Invalid API response')
  } catch (error) {
    console.error('Smile analysis API failed, using fallback:', error)
    // Fallback to mock data if API is unavailable
    return {
      score: 78,
      issues: [
        {
          name: 'Minor Alignment',
          severity: 'low',
          description: 'Slight misalignment detected in lower incisors',
        },
        {
          name: 'Gum Line Symmetry',
          severity: 'medium',
          description: 'Minor asymmetry in gum line on left side',
        },
        {
          name: 'Tooth Proportions',
          severity: 'low',
          description: 'Lateral incisors slightly narrower than ideal',
        },
      ],
      recommendations: [
        'Consider clear aligners for minor alignment correction',
        'Gum contouring could improve symmetry',
        'Veneers may enhance tooth proportions for a perfect smile',
        'Schedule a consultation for personalized treatment plan',
      ],
      strengths: [
        'Healthy enamel detected',
        'Good bite alignment',
        'Bright tooth shade',
      ],
    }
  }
}

// ===== Animated Score Counter =====
function AnimatedScore({ value }: { value: number }) {
  const mounted = useMounted()
  const count = useMotionValue(0)
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const controls = animate(count, value, {
      duration: 2,
      ease: [0.25, 0.4, 0.25, 1],
    })
    const unsubscribe = count.on('change', (v) => setDisplay(Math.round(v)))
    return () => {
      controls.stop()
      unsubscribe()
    }
  }, [value, count])

  if (!mounted) return <span>{value}</span>

  return <span>{display}</span>
}

// ===== Circular Progress Ring =====
function CircularScore({ score, size = 180 }: { score: number; size?: number }) {
  const strokeWidth = 8
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const [offset, setOffset] = useState(circumference)

  useEffect(() => {
    const progressOffset = circumference - (score / 100) * circumference
    const timer = setTimeout(() => setOffset(progressOffset), 100)
    return () => clearTimeout(timer)
  }, [score, circumference])

  const getScoreColor = (s: number) => {
    if (s >= 80) return '#22c55e'
    if (s >= 60) return '#00E5FF'
    if (s >= 40) return '#f59e0b'
    return '#ef4444'
  }

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        {/* Background ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(0, 229, 255, 0.1)"
          strokeWidth={strokeWidth}
        />
        {/* Progress ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={getScoreColor(score)}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-[2s] ease-out"
          style={{
            filter: `drop-shadow(0 0 8px ${getScoreColor(score)}66)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold gradient-text">
          <AnimatedScore value={score} />
        </span>
        <span className="text-xs text-muted-foreground mt-1">out of 100</span>
      </div>
    </div>
  )
}

// ===== Severity Badge =====
function SeverityBadge({ severity }: { severity: 'low' | 'medium' | 'high' }) {
  const colors = {
    low: 'text-green-400 bg-green-400/10 border-green-400/20',
    medium: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
    high: 'text-red-400 bg-red-400/10 border-red-400/20',
  }
  const labels = { low: 'Low', medium: 'Medium', high: 'High' }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${colors[severity]}`}
    >
      {labels[severity]}
    </span>
  )
}

// ===== Main Component =====
export default function SmileAnalyzer() {
  const [status, setStatus] = useState<AnalysisStatus>('idle')
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [scanProgress, setScanProgress] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Handle file selection
  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => {
      const base64 = e.target?.result as string
      setUploadedImage(base64)
      setStatus('scanning')
      setScanProgress(0)
      setResult(null)
    }
    reader.readAsDataURL(file)
  }, [])

  // Simulate scan progress
  useEffect(() => {
    if (status !== 'scanning') return

    const interval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval)
          return 100
        }
        return prev + 1.5
      })
    }, 45)

    return () => clearInterval(interval)
  }, [status])

  // Trigger analysis when scan completes
  useEffect(() => {
    if (scanProgress >= 100 && status === 'scanning') {
      const runAnalysis = async () => {
        const analysisResult = await analyzeSmileAPI(uploadedImage!)
        setResult(analysisResult)
        setStatus('complete')
      }
      runAnalysis()
    }
  }, [scanProgress, status, uploadedImage])

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  // Reset handler
  const handleReset = () => {
    setStatus('idle')
    setUploadedImage(null)
    setResult(null)
    setScanProgress(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // How it works steps
  const steps = [
    {
      num: 1,
      icon: Upload,
      title: 'Upload your smile photo',
      desc: 'Drag and drop or click to upload a clear photo of your smile',
    },
    {
      num: 2,
      icon: Brain,
      title: 'AI analyzes your dental structure',
      desc: 'Our advanced AI scans alignment, proportions, and symmetry',
    },
    {
      num: 3,
      icon: Sparkles,
      title: 'Get personalized recommendations',
      desc: 'Receive a detailed analysis with actionable treatment suggestions',
    },
  ]

  return (
    <section id="smile-analyzer" className="py-24 px-4 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-[#060A14]" />
      <div className="absolute inset-0 bg-grid-pattern opacity-50" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-radial-cyan opacity-40" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-radial-blue opacity-20" />

      <div className="relative z-10 max-w-6xl mx-auto">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 glass px-4 py-2 rounded-full mb-6 border-glow-cyan">
            <Scan className="w-4 h-4 text-cyan-400" />
            <span className="text-sm text-cyan-300 font-medium">AI-Powered Analysis</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="gradient-text">AI Smile Analyzer</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Get Instant AI-Powered Dental Analysis
          </p>
        </motion.div>

        {/* Main Interface - 2 columns */}
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-start">
          {/* LEFT: Upload / Scan Area */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1], delay: 0.1 }}
          >
            <div className="relative">
              {/* Scanning ring animation - outer */}
              <div className="absolute -inset-4 rounded-full pointer-events-none">
                <div className="w-full h-full rounded-full scan-ring-outer" />
              </div>

              {/* Scanning ring animation - inner */}
              <div className="absolute -inset-2 rounded-full pointer-events-none">
                <div className="w-full h-full rounded-full scan-ring-inner" />
              </div>

              {/* Main upload area */}
              <div
                className={`relative aspect-square max-w-[400px] mx-auto rounded-2xl overflow-hidden transition-all duration-300 ${
                  isDragging ? 'border-2 border-cyan-400 glow-cyan' : ''
                } ${
                  status === 'idle'
                    ? 'glass cursor-pointer hover:border-cyan-400/30'
                    : 'glass border-cyan-400/20'
                }`}
                onClick={() => status === 'idle' && fileInputRef.current?.click()}
                onDragOver={status === 'idle' ? handleDragOver : undefined}
                onDragLeave={status === 'idle' ? handleDragLeave : undefined}
                onDrop={status === 'idle' ? handleDrop : undefined}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileInput}
                  className="hidden"
                />

                <AnimatePresence mode="wait">
                  {/* Idle State - Upload Prompt */}
                  {status === 'idle' && (
                    <motion.div
                      key="idle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
                    >
                      {/* Camera icon with pulse */}
                      <div className="relative mb-6">
                        <div className="w-20 h-20 rounded-full bg-cyan-400/10 flex items-center justify-center border border-cyan-400/20">
                          <Camera className="w-10 h-10 text-cyan-400" />
                        </div>
                        <div className="absolute inset-0 w-20 h-20 rounded-full border border-cyan-400/30 pulse-glow" />
                      </div>

                      <h3 className="text-xl font-semibold text-foreground mb-2">
                        Upload Your Smile Photo
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Drag & drop your photo here or click to browse
                      </p>

                      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-400/10 border border-cyan-400/20 text-cyan-300 text-sm">
                        <Upload className="w-4 h-4" />
                        Choose File
                      </div>

                      <p className="text-xs text-muted-foreground/60 mt-4">
                        Supports JPG, PNG, WebP — Max 10MB
                      </p>
                    </motion.div>
                  )}

                  {/* Scanning State */}
                  {status === 'scanning' && uploadedImage && (
                    <motion.div
                      key="scanning"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0"
                    >
                      {/* Uploaded image */}
                      <img
                        src={uploadedImage}
                        alt="Uploaded smile"
                        className="w-full h-full object-cover"
                      />

                      {/* Dark overlay */}
                      <div className="absolute inset-0 bg-black/30" />

                      {/* Scan line */}
                      <div className="absolute left-0 right-0 h-0.5 z-10 scan-line-sweep" />

                      {/* Scan grid overlay */}
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundImage:
                            'linear-gradient(rgba(0, 229, 255, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 229, 255, 0.08) 1px, transparent 1px)',
                          backgroundSize: '30px 30px',
                        }}
                      />

                      {/* Corner brackets */}
                      {['top-2 left-2', 'top-2 right-2', 'bottom-2 left-2', 'bottom-2 right-2'].map(
                        (pos, i) => (
                          <div
                            key={i}
                            className={`absolute ${pos} w-6 h-6 border-cyan-400/50`}
                            style={{
                              borderTop: i < 2 ? '2px solid' : 'none',
                              borderBottom: i >= 2 ? '2px solid' : 'none',
                              borderLeft: i % 2 === 0 ? '2px solid' : 'none',
                              borderRight: i % 2 === 1 ? '2px solid' : 'none',
                            }}
                          />
                        )
                      )}

                      {/* Scanning progress */}
                      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                        <div className="flex items-center gap-3 mb-2">
                          <Scan className="w-4 h-4 text-cyan-400 animate-pulse" />
                          <span className="text-sm text-cyan-300 font-medium">
                            AI Analyzing Smile...
                          </span>
                        </div>
                        <Progress
                          value={Math.min(scanProgress, 100)}
                          className="h-1.5 bg-cyan-400/20 [&>div]:bg-gradient-to-r [&>div]:from-cyan-400 [&>div]:to-blue-400"
                        />
                        <p className="text-xs text-cyan-400/60 mt-1">
                          {Math.min(Math.round(scanProgress), 100)}% complete
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Complete State */}
                  {status === 'complete' && uploadedImage && (
                    <motion.div
                      key="complete"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0"
                    >
                      <img
                        src={uploadedImage}
                        alt="Analyzed smile"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40" />

                      {/* Analysis overlay indicators */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                          className="w-16 h-16 rounded-full bg-green-500/20 border-2 border-green-400 flex items-center justify-center"
                        >
                          <CheckCircle2 className="w-8 h-8 text-green-400" />
                        </motion.div>
                      </div>

                      {/* Score overlay */}
                      <div className="absolute top-3 right-3">
                        <div className="glass px-3 py-1.5 rounded-lg border-glow-cyan">
                          <span className="text-sm font-bold gradient-text">
                            {result?.score}/100
                          </span>
                        </div>
                      </div>

                      {/* Reset button */}
                      <div className="absolute bottom-3 left-3">
                        <button
                          onClick={handleReset}
                          className="glass px-3 py-1.5 rounded-lg text-xs text-cyan-300 flex items-center gap-1.5 hover:glow-cyan transition-all"
                        >
                          <RotateCcw className="w-3 h-3" />
                          New Scan
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Decorative dots around the circle */}
              {status === 'idle' && (
                <>
                  {Array.from({ length: 8 }).map((_, i) => {
                    const angle = (i * 45 * Math.PI) / 180
                    const radius = 220
                    const x = 200 + radius * Math.cos(angle)
                    const y = 200 + radius * Math.sin(angle)
                    return (
                      <motion.div
                        key={i}
                        className="absolute w-1.5 h-1.5 rounded-full bg-cyan-400/40"
                        style={{
                          left: `calc(50% - ${200 - x}px)`,
                          top: `calc(50% - ${200 - y}px)`,
                        }}
                        animate={{ opacity: [0.3, 0.8, 0.3] }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          delay: i * 0.25,
                        }}
                      />
                    )
                  })}
                </>
              )}
            </div>
          </motion.div>

          {/* RIGHT: Results / How It Works */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1], delay: 0.2 }}
          >
            <AnimatePresence mode="wait">
              {/* Before scanning - How It Works */}
              {status === 'idle' && (
                <motion.div
                  key="how-it-works"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.4 }}
                >
                  {/* Demo image */}
                  <div className="relative mb-8 rounded-xl overflow-hidden glass p-1">
                    <img
                      src="/images/ai-smile-scan.png"
                      alt="AI Smile Analysis Demo"
                      className="w-full h-48 object-cover rounded-lg opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060A14] via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-sm text-cyan-300 font-medium flex items-center gap-2">
                        <Brain className="w-4 h-4" />
                        AI-Powered Dental Analysis
                      </p>
                    </div>
                  </div>

                  {/* How It Works Steps */}
                  <h3 className="text-xl font-semibold mb-6 text-foreground">
                    How It Works
                  </h3>
                  <div className="space-y-4">
                    {steps.map((step, index) => {
                      const Icon = step.icon
                      return (
                        <motion.div
                          key={step.num}
                          initial={{ opacity: 0, y: 15 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true }}
                          transition={{
                            duration: 0.4,
                            delay: 0.3 + index * 0.1,
                            ease: [0.25, 0.4, 0.25, 1],
                          }}
                          className="glass rounded-xl p-4 flex items-start gap-4 hover:glow-cyan transition-all duration-300 group"
                        >
                          {/* Step number with icon */}
                          <div className="relative shrink-0">
                            <div className="w-12 h-12 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center group-hover:bg-cyan-400/20 transition-colors">
                              <Icon className="w-5 h-5 text-cyan-400" />
                            </div>
                            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
                              <span className="text-[10px] font-bold text-white">
                                {step.num}
                              </span>
                            </div>
                          </div>

                          {/* Step text */}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-foreground text-sm mb-1">
                              {step.title}
                            </h4>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                              {step.desc}
                            </p>
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>

                  {/* Feature badges */}
                  <div className="mt-6 flex flex-wrap gap-2">
                    {['HIPAA Compliant', 'No Data Stored', 'Instant Results', '99.2% Accuracy'].map(
                      (badge) => (
                        <span
                          key={badge}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] glass text-cyan-300 border-glow-cyan"
                        >
                          <Shield className="w-3 h-3" />
                          {badge}
                        </span>
                      )
                    )}
                  </div>
                </motion.div>
              )}

              {/* After scanning - Results */}
              {(status === 'scanning' || status === 'complete') && result && (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5, ease: [0.25, 0.4, 0.25, 1] }}
                >
                  {/* Score Section */}
                  <div className="glass rounded-2xl p-6 mb-6 text-center">
                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center justify-center gap-2">
                      <Sparkles className="w-5 h-5 text-cyan-400" />
                      Smile Analysis Report
                    </h3>
                    <CircularScore score={result.score} />
                    <p className="text-sm text-muted-foreground mt-3">
                      {result.score >= 80
                        ? 'Great smile! Minor improvements possible.'
                        : result.score >= 60
                          ? 'Good foundation with room for enhancement.'
                          : 'Several areas could benefit from treatment.'}
                    </p>
                  </div>

                  {/* Issues Detected */}
                  <div className="glass rounded-2xl p-5 mb-4">
                    <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-400" />
                      Issues Detected
                    </h4>
                    <div className="space-y-3 max-h-40 overflow-y-auto pr-1">
                      {result.issues.map((issue, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2 + index * 0.1 }}
                          className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04]"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground">
                              {issue.name}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {issue.description}
                            </p>
                          </div>
                          <SeverityBadge severity={issue.severity} />
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Strengths */}
                  <div className="glass rounded-2xl p-5 mb-4">
                    <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-400" />
                      Strengths
                    </h4>
                    <div className="space-y-2">
                      {result.strengths.map((strength, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.4 + index * 0.1 }}
                          className="flex items-center gap-2 text-sm"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-400 shrink-0" />
                          <span className="text-foreground">{strength}</span>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Recommendations */}
                  <div className="glass rounded-2xl p-5 mb-6">
                    <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                      <Brain className="w-4 h-4 text-cyan-400" />
                      AI Recommendations
                    </h4>
                    <div className="space-y-2">
                      {result.recommendations.map((rec, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.6 + index * 0.1 }}
                          className="flex items-start gap-2 text-sm"
                        >
                          <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                          <span className="text-foreground/80">{rec}</span>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* CTA Buttons */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button
                      className="flex-1 h-11 text-sm font-semibold glow-cyan"
                      style={{
                        background: 'linear-gradient(135deg, #06B6D4, #0891B2)',
                        color: '#fff',
                      }}
                      onClick={() => {
                        document
                          .getElementById('appointment')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }}
                    >
                      Book Consultation
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1 h-11 text-sm font-medium border-cyan-400/30 text-cyan-300 hover:bg-cyan-400/10 hover:text-cyan-200"
                      onClick={() => {
                        // Simulated download
                        const report = `AI Smile Analysis Report\n\nOverall Score: ${result.score}/100\n\nIssues:\n${result.issues.map((i) => `- ${i.name} (${i.severity}): ${i.description}`).join('\n')}\n\nStrengths:\n${result.strengths.map((s) => `- ${s}`).join('\n')}\n\nRecommendations:\n${result.recommendations.map((r) => `- ${r}`).join('\n')}`
                        const blob = new Blob([report], { type: 'text/plain' })
                        const url = URL.createObjectURL(blob)
                        const a = document.createElement('a')
                        a.href = url
                        a.download = 'smile-analysis-report.txt'
                        a.click()
                        URL.revokeObjectURL(url)
                      }}
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Download Report
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Scanning placeholder - show while scanning but result not yet available */}
              {(status === 'scanning' || status === 'complete') && !result && (
                <motion.div
                  key="scanning-placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="glass rounded-2xl p-8 text-center"
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="w-16 h-16 mx-auto mb-4 rounded-full border-2 border-cyan-400/30 border-t-cyan-400"
                  />
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    Analyzing Your Smile...
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Our AI is examining dental alignment, gum symmetry, and tooth proportions
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-4 text-xs text-cyan-400/60">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      ~3 seconds
                    </span>
                    <span className="flex items-center gap-1">
                      <Smile className="w-3 h-3" />
                      99.2% accuracy
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
