'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  MessageSquare,
  X,
  Send,
  Loader2,
  Wifi,
  WifiOff,
  User as UserIcon,
  Maximize2,
  Minimize2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import { useConsultationStore, type ChatMessage } from '@/lib/consultation-store'
import { consultationFetch } from '@/lib/consultation-api'
import { useSignaling } from '@/hooks/use-signaling'
import { useWebRTC } from '@/hooks/use-webrtc'
import { useIsMobile } from '@/hooks/use-mobile'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

interface PatientVideoRoomProps {
  sessionId: string
  onLeave?: () => void
}

// ── Chat Panel (extracted as separate component to avoid render-time creation) ──

function ChatPanel({
  chatMessages,
  chatInput,
  setChatInput,
  onSend,
  chatEnabled,
  userId,
  chatEndRef,
}: {
  chatMessages: ChatMessage[]
  chatInput: string
  setChatInput: (v: string) => void
  onSend: () => void
  chatEnabled: boolean
  userId?: string
  chatEndRef: React.RefObject<HTMLDivElement | null>
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {chatMessages.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className="size-8 mx-auto text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No messages yet</p>
          </div>
        ) : (
          chatMessages.map((msg: ChatMessage) => {
            const isOwn = msg.userId === userId
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                    isOwn
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground'
                  }`}
                >
                  {!isOwn && (
                    <p className="text-xs font-medium opacity-70 mb-0.5">{msg.userName}</p>
                  )}
                  <p>{msg.message}</p>
                  <p className={`text-[10px] mt-1 ${isOwn ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                    {new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </motion.div>
            )
          })
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Chat Input */}
      <div className="p-3 border-t border-border">
        <div className="flex gap-2">
          <Input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                onSend()
              }
            }}
            placeholder={chatEnabled ? 'Type a message...' : 'Chat is disabled'}
            disabled={!chatEnabled}
            className="flex-1"
          />
          <Button
            size="icon"
            onClick={onSend}
            disabled={!chatInput.trim() || !chatEnabled}
          >
            <Send className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

// ── Main Video Room Component ──────────────────────────────────────────────

export function PatientVideoRoom({ sessionId, onLeave }: PatientVideoRoomProps) {
  const isMobile = useIsMobile()
  const {
    consultationUser,
    currentSession,
    sessionStatus,
    chatMessages,
    chatEnabled,
    localStream,
    remoteStreams,
    isVideoOn,
    isAudioOn,
    setSession,
    setSessionStatus,
  } = useConsultationStore()

  const signaling = useSignaling()
  const webrtc = useWebRTC()

  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const [chatInput, setChatInput] = useState('')
  const [isConnecting, setIsConnecting] = useState(true)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const hasJoinedRef = useRef(false)
  const joinAttemptedRef = useRef(false)

  // Derive connection state from remoteStreams instead of managing with setState in effects
  const connectionState = useMemo<'connecting' | 'connected' | 'disconnected'>(() => {
    if (remoteStreams.size > 0) return 'connected'
    if (isConnecting) return 'connecting'
    return 'disconnected'
  }, [remoteStreams.size, isConnecting])

  // ── Connect local video stream ────────────────────────────────────────────

  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  // ── Connect remote video stream ───────────────────────────────────────────

  useEffect(() => {
    const streams = Array.from(remoteStreams.values())
    if (streams.length > 0 && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = streams[0]
    }
  }, [remoteStreams])

  // ── Fetch session details from API ────────────────────────────────────────

  const fetchSessionDetails = useCallback(async () => {
    if (!consultationUser?.id || !sessionId) return null
    try {
      const res = await consultationFetch(`/api/consultation/sessions?userId=${consultationUser.id}`)
      const data = await res.json()
      if (data.success) {
        const session = data.data.find((s: { id: string }) => s.id === sessionId)
        if (session) {
          setSession(session)
          setSessionStatus(session.status as 'waiting' | 'live' | 'idle' | 'ended')
          return session
        }
      }
    } catch {
      // Continue without session details
    }
    return null
  }, [consultationUser, sessionId, setSession, setSessionStatus])

  // ── Initialize: connect signaling + start camera ──────────────────────────

  useEffect(() => {
    let mounted = true

    const init = async () => {
      try {
        // Fetch session details first
        await fetchSessionDetails()

        // Connect to signaling server
        signaling.connect()

        // Start camera
        await webrtc.startCamera()

        if (mounted) {
          setIsConnecting(false)
        }
      } catch (err) {
        console.error('Failed to initialize video room:', err)
        if (mounted) {
          setConnectionError(err instanceof Error ? err.message : 'Failed to initialize')
          setIsConnecting(false)
        }
      }
    }

    init()

    return () => {
      mounted = false
    }
  }, []) // Only run once on mount

  // ── Join session once signaling is connected ──────────────────────────────

  useEffect(() => {
    if (signaling.isConnected.current && !joinAttemptedRef.current && !hasJoinedRef.current) {
      joinAttemptedRef.current = true
      hasJoinedRef.current = true
      signaling.joinSession({ sessionId })
    }
  }, [signaling, sessionId])

  // ── Listen for WebRTC signaling events from the signaling hook ─────────────

  useEffect(() => {
    const onSendOffer = (event: Event) => {
      const { targetUserId, offer } = (event as CustomEvent).detail
      signaling.sendOffer({ targetUserId, offer })
    }

    const onSendAnswer = (event: Event) => {
      const { targetUserId, answer } = (event as CustomEvent).detail
      signaling.sendAnswer({ targetUserId, answer })
    }

    const onLocalIceCandidate = (event: Event) => {
      const { targetUserId, candidate } = (event as CustomEvent).detail
      signaling.sendIceCandidate({ targetUserId, candidate })
    }

    window.addEventListener('webrtc-send-offer', onSendOffer)
    window.addEventListener('webrtc-send-answer', onSendAnswer)
    window.addEventListener('webrtc-local-ice-candidate', onLocalIceCandidate)

    return () => {
      window.removeEventListener('webrtc-send-offer', onSendOffer)
      window.removeEventListener('webrtc-send-answer', onSendAnswer)
      window.removeEventListener('webrtc-local-ice-candidate', onLocalIceCandidate)
    }
  }, [signaling])

  // ── Dispatch participant-joined events for WebRTC hook ────────────────────

  useEffect(() => {
    const onParticipantJoined = (participant: { userId: string }) => {
      window.dispatchEvent(
        new CustomEvent('webrtc-participant-joined', {
          detail: { participant },
        })
      )
    }

    // Listen for store participant additions to dispatch to WebRTC
    const unsubscribe = useConsultationStore.subscribe((state, prevState) => {
      if (state.participants.length > prevState.participants.length) {
        const newParticipants = state.participants.filter(
          (p) => !prevState.participants.some((pp) => pp.userId === p.userId)
        )
        newParticipants.forEach((p) => onParticipantJoined(p))
      }
    })

    return () => unsubscribe()
  }, [])

  // ── Auto-scroll chat ──────────────────────────────────────────────────────

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  // ── Handle leave session ──────────────────────────────────────────────────

  const handleLeave = useCallback(() => {
    if (currentSession) {
      signaling.leaveSession({ sessionId: currentSession.id })
    }
    signaling.disconnect()
    webrtc.closeAllConnections()
    setSession(null)
    setSessionStatus('idle')
    onLeave?.()
  }, [currentSession, signaling, webrtc, setSession, setSessionStatus, onLeave])

  // ── Handle reconnect ──────────────────────────────────────────────────────

  const handleReconnect = useCallback(() => {
    setConnectionError(null)
    setIsConnecting(true)
    joinAttemptedRef.current = false
    hasJoinedRef.current = false

    // Disconnect first
    signaling.disconnect()
    webrtc.closeAllConnections()

    // Reconnect
    signaling.connect()
    webrtc.startCamera().then(() => {
      setIsConnecting(false)
    }).catch((err) => {
      setConnectionError(err instanceof Error ? err.message : 'Failed to reconnect')
      setIsConnecting(false)
    })
  }, [signaling, webrtc])

  // ── Cleanup on unmount ────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      webrtc.stopCamera()
      signaling.disconnect()
    }
  }, [webrtc, signaling])

  // ── Send chat message ─────────────────────────────────────────────────────

  const handleSendChat = useCallback(() => {
    if (!chatInput.trim() || !chatEnabled) return
    signaling.sendChatMessage({ message: chatInput.trim() })
    setChatInput('')
  }, [chatInput, chatEnabled, signaling])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="fixed inset-0 z-50 bg-black"
    >
      <div className="h-full flex flex-col">
        {/* ── Top Bar ──────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-4 py-2 bg-background/80 backdrop-blur-sm border-b border-border z-10">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className={`size-2.5 rounded-full ${
                connectionState === 'connected'
                  ? 'bg-green-500 animate-pulse'
                  : connectionState === 'connecting'
                    ? 'bg-yellow-500 animate-pulse'
                    : 'bg-red-500'
              }`} />
              <span className="text-sm font-medium text-white">
                {connectionState === 'connected'
                  ? 'Live'
                  : connectionState === 'connecting'
                    ? 'Connecting...'
                    : 'Disconnected'}
              </span>
            </div>
            {currentSession && (
              <Badge variant="outline" className="text-xs">
                {currentSession.title || 'Dental Consultation'}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Reconnect button when disconnected */}
            {connectionState === 'disconnected' && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleReconnect}
                className="gap-1.5 text-xs"
              >
                <RefreshCw className="size-3.5" />
                Reconnect
              </Button>
            )}

            {/* Chat toggle (desktop) */}
            {!isMobile && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsChatOpen(!isChatOpen)}
                className="relative"
              >
                <MessageSquare className="size-4" />
                {chatMessages.length > 0 && (
                  <span className="absolute -top-1 -right-1 size-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center">
                    {chatMessages.length > 9 ? '9+' : chatMessages.length}
                  </span>
                )}
              </Button>
            )}

            {/* Fullscreen toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsFullscreen(!isFullscreen)}
            >
              {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </Button>
          </div>
        </div>

        {/* ── Main Content ──────────────────────────────────────────────── */}
        <div className="flex-1 flex overflow-hidden">
          {/* Video Area */}
          <div className="flex-1 relative bg-gray-950">
            {/* Remote Video (Dentist) */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />

            {/* Connection Error Overlay */}
            <AnimatePresence>
              {connectionError && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center bg-gray-950/90"
                >
                  <div className="text-center max-w-sm mx-auto px-4">
                    <AlertCircle className="size-16 mx-auto text-red-500 mb-4" />
                    <h3 className="text-lg font-medium text-white mb-2">Connection Error</h3>
                    <p className="text-sm text-gray-400 mb-4">{connectionError}</p>
                    <div className="flex gap-3 justify-center">
                      <Button
                        variant="outline"
                        onClick={handleReconnect}
                        className="gap-2"
                      >
                        <RefreshCw className="size-4" />
                        Try Again
                      </Button>
                      <Button variant="destructive" onClick={handleLeave}>
                        <PhoneOff className="size-4 mr-2" />
                        Leave
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Waiting / Connecting overlay */}
            <AnimatePresence>
              {!connectionError && (sessionStatus === 'waiting' || connectionState === 'connecting') && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center bg-gray-950/90"
                >
                  <div className="text-center">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                      className="mb-4"
                    >
                      <div className="size-16 mx-auto rounded-full border-2 border-t-transparent border-primary" />
                    </motion.div>
                    <h3 className="text-lg font-medium text-white mb-1">
                      {isConnecting ? 'Connecting...' : 'Waiting for dentist to go live...'}
                    </h3>
                    <p className="text-sm text-gray-400">
                      Please wait while the dentist starts the session
                    </p>
                    {sessionStatus === 'waiting' && (
                      <p className="text-xs text-gray-500 mt-2">
                        You&apos;ll be automatically connected when the session goes live
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* No remote stream placeholder */}
            {remoteStreams.size === 0 && sessionStatus !== 'waiting' && !isConnecting && !connectionError && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <UserIcon className="size-20 mx-auto text-gray-600 mb-3" />
                  <p className="text-gray-400">Waiting for dentist&apos;s video...</p>
                </div>
              </div>
            )}

            {/* Local Video (Self-view PiP) */}
            <div className="absolute bottom-4 right-4 w-32 sm:w-40 aspect-video rounded-lg overflow-hidden border-2 border-white/20 shadow-xl z-10">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${!isVideoOn ? 'hidden' : ''}`}
              />
              {!isVideoOn && (
                <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                  <VideoOff className="size-6 text-gray-400" />
                </div>
              )}
              <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[10px] bg-black/60 text-white">
                You
              </div>
            </div>

            {/* Connection status indicator */}
            <div className="absolute top-3 left-3 z-10">
              <Badge
                variant="outline"
                className={`gap-1.5 text-xs backdrop-blur-sm ${
                  connectionState === 'connected'
                    ? 'bg-green-500/10 border-green-500/30 text-green-400'
                    : connectionState === 'connecting'
                      ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'
                      : 'bg-red-500/10 border-red-500/30 text-red-400'
                }`}
              >
                {connectionState === 'connected' ? (
                  <Wifi className="size-3" />
                ) : (
                  <WifiOff className="size-3" />
                )}
                {connectionState === 'connected'
                  ? 'Connected'
                  : connectionState === 'connecting'
                    ? 'Connecting'
                    : 'Disconnected'}
              </Badge>
            </div>
          </div>

          {/* Chat Panel (Desktop) */}
          {!isMobile && isChatOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-l border-border bg-background flex flex-col"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h3 className="font-medium text-sm flex items-center gap-2">
                  <MessageSquare className="size-4" />
                  Chat
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => setIsChatOpen(false)}
                >
                  <X className="size-3.5" />
                </Button>
              </div>
              <ChatPanel
                chatMessages={chatMessages}
                chatInput={chatInput}
                setChatInput={setChatInput}
                onSend={handleSendChat}
                chatEnabled={chatEnabled}
                userId={consultationUser?.id}
                chatEndRef={chatEndRef}
              />
            </motion.div>
          )}
        </div>

        {/* ── Video Controls ──────────────────────────────────────────────── */}
        <div className="flex items-center justify-center gap-3 py-3 px-4 bg-background/80 backdrop-blur-sm border-t border-border">
          <Button
            variant="outline"
            size="icon"
            onClick={webrtc.toggleVideo}
            className={`rounded-full size-12 ${!isVideoOn ? 'bg-red-500/10 border-red-500/30 text-red-500' : ''}`}
          >
            {isVideoOn ? <Video className="size-5" /> : <VideoOff className="size-5" />}
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={webrtc.toggleAudio}
            className={`rounded-full size-12 ${!isAudioOn ? 'bg-red-500/10 border-red-500/30 text-red-500' : ''}`}
          >
            {isAudioOn ? <Mic className="size-5" /> : <MicOff className="size-5" />}
          </Button>

          {/* Chat button (mobile) */}
          {isMobile && (
            <Sheet open={isChatOpen} onOpenChange={setIsChatOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="rounded-full size-12 relative"
                >
                  <MessageSquare className="size-5" />
                  {chatMessages.length > 0 && (
                    <span className="absolute -top-1 -right-1 size-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center">
                      {chatMessages.length > 9 ? '9+' : chatMessages.length}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[70vh] p-0">
                <SheetHeader className="px-4 py-3 border-b">
                  <SheetTitle className="text-sm flex items-center gap-2">
                    <MessageSquare className="size-4" />
                    Chat
                  </SheetTitle>
                </SheetHeader>
                <ChatPanel
                  chatMessages={chatMessages}
                  chatInput={chatInput}
                  setChatInput={setChatInput}
                  onSend={handleSendChat}
                  chatEnabled={chatEnabled}
                  userId={consultationUser?.id}
                  chatEndRef={chatEndRef}
                />
              </SheetContent>
            </Sheet>
          )}

          <Button
            variant="destructive"
            size="icon"
            onClick={handleLeave}
            className="rounded-full size-12"
          >
            <PhoneOff className="size-5" />
          </Button>
        </div>
      </div>
    </motion.div>
  )
}
