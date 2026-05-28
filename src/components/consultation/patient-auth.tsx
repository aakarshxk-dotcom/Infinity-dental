'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LogIn, UserPlus, Mail, Lock, User, Phone, Calendar, Heart, Eye, EyeOff, Loader2, CheckCircle2, Clock } from 'lucide-react'
import { useConsultationStore } from '@/lib/consultation-store'
import { consultationFetch } from '@/lib/consultation-api'
import { LogoIcon } from '@/components/logo'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export function PatientAuth() {
  const { setUser, setError, error } = useConsultationStore()
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login')
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [registrationPending, setRegistrationPending] = useState(false)
  const [registeredEmail, setRegisteredEmail] = useState('')

  // Login fields
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // Register fields
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regAge, setRegAge] = useState('')
  const [regGender, setRegGender] = useState('')

  const displayError = localError || error

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    setError(null)

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLocalError('Please fill in all fields')
      return
    }

    setIsLoading(true)
    try {
      const res = await consultationFetch('/api/consultation/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      })
      const data = await res.json()

      if (!data.success) {
        setLocalError(data.error || 'Login failed')
        return
      }

      setUser(data.data.user, data.data.token)
    } catch {
      setLocalError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    setError(null)

    if (!regName.trim() || !regEmail.trim() || !regPhone.trim() || !regPassword.trim()) {
      setLocalError('Please fill in all required fields')
      return
    }

    if (regPassword.length < 6) {
      setLocalError('Password must be at least 6 characters')
      return
    }

    setIsLoading(true)
    try {
      const res = await consultationFetch('/api/consultation/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          phone: regPhone,
          password: regPassword,
          age: regAge ? parseInt(regAge) : undefined,
          gender: regGender || undefined,
        }),
      })
      const data = await res.json()

      if (!data.success) {
        setLocalError(data.error || 'Registration failed')
        return
      }

      // Show pending approval message instead of auto-login
      setRegisteredEmail(regEmail)
      setRegistrationPending(true)
    } catch {
      setLocalError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Show pending approval screen after successful registration
  if (registrationPending) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-radial-cyan">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          <Card className="border-glow-cyan shadow-lg">
            <CardContent className="pt-8 pb-6">
              <div className="text-center space-y-4">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
                >
                  <CheckCircle2 className="size-16 mx-auto text-green-500" />
                </motion.div>

                <div>
                  <h2 className="text-xl font-semibold gradient-text">Registration Successful!</h2>
                  <p className="text-sm text-muted-foreground mt-1">{registeredEmail}</p>
                </div>

                <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-4 text-left">
                  <div className="flex items-start gap-3">
                    <Clock className="size-5 text-yellow-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-sm text-yellow-700 dark:text-yellow-400">
                        Admin Approval Required
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Your account has been created, but you need admin approval before you can join live consultation sessions.
                        Our dental team will review your registration shortly.
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  You&apos;ll be able to log in and join live sessions once approved.
                </p>

                <Button
                  className="w-full gap-2"
                  onClick={() => {
                    setRegistrationPending(false)
                    setActiveTab('login')
                    setLoginEmail(registeredEmail)
                  }}
                >
                  <LogIn className="size-4" />
                  Go to Login
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-radial-cyan">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        <Card className="border-glow-cyan shadow-lg">
          <CardHeader className="text-center pb-2">
            <motion.div
              className="flex justify-center mb-3"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
            >
              <div className="relative">
                <LogoIcon size={48} />
                <div className="absolute inset-0 rounded-lg opacity-0 dark:opacity-40 blur-md pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(0,229,255,0.3) 0%, transparent 70%)' }} />
              </div>
            </motion.div>
            <CardTitle className="text-xl gradient-text">Patient Portal</CardTitle>
            <CardDescription>Access your live dental consultation</CardDescription>
          </CardHeader>

          <CardContent>
            <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as 'login' | 'register'); setLocalError(null); setError(null) }}>
              <TabsList className="w-full mb-4">
                <TabsTrigger value="login" className="flex-1 gap-1.5">
                  <LogIn className="size-3.5" />
                  Login
                </TabsTrigger>
                <TabsTrigger value="register" className="flex-1 gap-1.5">
                  <UserPlus className="size-3.5" />
                  Register
                </TabsTrigger>
              </TabsList>

              <AnimatePresence>
                {displayError && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm"
                  >
                    {displayError}
                  </motion.div>
                )}
              </AnimatePresence>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email" className="flex items-center gap-1.5">
                      <Mail className="size-3.5" />
                      Email
                    </Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="your@email.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      disabled={isLoading}
                      autoComplete="email"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password" className="flex items-center gap-1.5">
                      <Lock className="size-3.5" />
                      Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        disabled={isLoading}
                        autoComplete="current-password"
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="size-4 animate-spin mr-2" />
                        Signing in...
                      </>
                    ) : (
                      <>
                        <LogIn className="size-4 mr-2" />
                        Sign In
                      </>
                    )}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reg-name" className="flex items-center gap-1.5">
                      <User className="size-3.5" />
                      Full Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="reg-name"
                      type="text"
                      placeholder="John Doe"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      disabled={isLoading}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="reg-email" className="flex items-center gap-1.5">
                        <Mail className="size-3.5" />
                        Email <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="reg-email"
                        type="email"
                        placeholder="your@email.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        disabled={isLoading}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-phone" className="flex items-center gap-1.5">
                        <Phone className="size-3.5" />
                        Phone <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="reg-phone"
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-password" className="flex items-center gap-1.5">
                      <Lock className="size-3.5" />
                      Password <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Minimum 6 characters"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        disabled={isLoading}
                        autoComplete="new-password"
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="reg-age" className="flex items-center gap-1.5">
                        <Calendar className="size-3.5" />
                        Age
                      </Label>
                      <Input
                        id="reg-age"
                        type="number"
                        placeholder="25"
                        min="1"
                        max="120"
                        value={regAge}
                        onChange={(e) => setRegAge(e.target.value)}
                        disabled={isLoading}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-gender" className="flex items-center gap-1.5">
                        <Heart className="size-3.5" />
                        Gender
                      </Label>
                      <Select value={regGender} onValueChange={setRegGender} disabled={isLoading}>
                        <SelectTrigger id="reg-gender">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                          <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="size-4 animate-spin mr-2" />
                        Creating account...
                      </>
                    ) : (
                      <>
                        <UserPlus className="size-4 mr-2" />
                        Create Account
                      </>
                    )}
                  </Button>

                  <p className="text-xs text-muted-foreground text-center">
                    After registration, admin approval is required before you can join live sessions.
                  </p>
                </form>
              </TabsContent>
            </Tabs>

            <div className="mt-4 text-center text-xs text-muted-foreground">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
