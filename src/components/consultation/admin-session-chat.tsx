'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send,
  MessageSquare,
  MessageSquareOff,
  Volume2,
  VolumeX,
  Hash,
  Clock,
  Shield,
  Info,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useConsultationStore, type ChatMessage } from '@/lib/consultation-store'
import { consultationFetch } from '@/lib/consultation-api'
import { useSignaling } from '@/hooks/use-signaling'

interface AdminSessionChatProps {
  sessionId: string
  sessionStatus: 'waiting' | 'live' | 'ended'
}

export default function AdminSessionChat({
  sessionId,
  sessionStatus,
}: AdminSessionChatProps) {
  const [messageInput, setMessageInput] = useState('')
  const [mutedUsers, setMutedUsers] = useState<Set<string>>(new Set())
  const [isSending, setIsSending] = useState(false)
  const [isTogglingChat, setIsTogglingChat] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const {
    chatMessages,
    chatEnabled,
    participants,
    consultationUser,
    setChatMessages,
  } = useConsultationStore()

  const { sendChatMessage, toggleChat, muteParticipant } = useSignaling()

  // Fetch chat messages from API
  const fetchMessages = useCallback(async () => {
    try {
      const res = await consultationFetch(`/api/consultation/chat?sessionId=${sessionId}`)
      if (res.ok) {
        const json = await res.json()
        if (json.success && Array.isArray(json.data)) {
          const messages: ChatMessage[] = json.data.map((msg: Record<string, unknown>) => ({
            id: msg.id as string,
            userId: msg.userId as string,
            userName: (msg.user as Record<string, string>)?.name || 'Unknown',
            message: msg.message as string,
            type: msg.type as string,
            timestamp: msg.createdAt as string,
          }))
          setChatMessages(messages)
        }
      }
    } catch {
      // Silently fail, real-time will catch up
    }
  }, [sessionId, setChatMessages])

  // Load messages on mount
  useEffect(() => {
    if (sessionId) {
      fetchMessages()
    }
  }, [sessionId, fetchMessages])

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      const el = scrollRef.current
      // Only auto-scroll if user is near bottom
      const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100
      if (isNearBottom) {
        el.scrollTop = el.scrollHeight
      }
    }
  }, [chatMessages])

  // Send message
  const handleSendMessage = useCallback(async () => {
    const trimmed = messageInput.trim()
    if (!trimmed || !consultationUser || !chatEnabled) return

    setIsSending(true)
    try {
      // Save to API
      const res = await consultationFetch('/api/consultation/chat', {
        method: 'POST',
        body: JSON.stringify({
          sessionId,
          userId: consultationUser.id,
          message: trimmed,
          type: 'text',
        }),
      })

      if (res.ok) {
        // Send via signaling for real-time
        sendChatMessage({ message: trimmed, type: 'text' })
        setMessageInput('')
        inputRef.current?.focus()
      }
    } catch {
      // Error silently
    } finally {
      setIsSending(false)
    }
  }, [messageInput, consultationUser, chatEnabled, sessionId, sendChatMessage])

  // Toggle chat for session
  const handleToggleChat = useCallback(async () => {
    setIsTogglingChat(true)
    try {
      const newState = !chatEnabled
      const res = await consultationFetch(`/api/consultation/session/${sessionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ chatEnabled: newState }),
      })

      if (res.ok) {
        toggleChat({ sessionId, enabled: newState })
      }
    } catch {
      // Error silently
    } finally {
      setIsTogglingChat(false)
    }
  }, [chatEnabled, sessionId, toggleChat])

  // Mute individual patient
  const handleMuteUser = useCallback(
    (userId: string) => {
      const newMuted = new Set(mutedUsers)
      if (newMuted.has(userId)) {
        newMuted.delete(userId)
      } else {
        newMuted.add(userId)
        muteParticipant({ userId, sessionId })
      }
      setMutedUsers(newMuted)
    },
    [mutedUsers, muteParticipant, sessionId]
  )

  // Filter visible messages (hide muted users' messages)
  const visibleMessages = chatMessages.filter((msg) => {
    if (msg.type === 'system') return true
    return !mutedUsers.has(msg.userId)
  })

  const adminId = consultationUser?.id

  // Format timestamp
  const formatTime = (timestamp: string | Date) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-blue-500" />
          <h3 className="font-semibold text-sm">Chat</h3>
          <Badge variant="outline" className="text-xs">
            <Hash className="h-2.5 w-2.5 mr-0.5" />
            {visibleMessages.length}
          </Badge>
        </div>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={chatEnabled ? 'ghost' : 'destructive'}
                size="icon"
                className="h-7 w-7"
                onClick={handleToggleChat}
                disabled={isTogglingChat || sessionStatus === 'ended'}
              >
                {chatEnabled ? (
                  <MessageSquare className="h-3.5 w-3.5" />
                ) : (
                  <MessageSquareOff className="h-3.5 w-3.5" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {chatEnabled ? 'Disable chat for session' : 'Enable chat for session'}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* ── Chat disabled banner ──────────────────────────────────────────── */}
      {!chatEnabled && (
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-700 text-xs flex items-center gap-1.5">
          <MessageSquareOff className="h-3.5 w-3.5" />
          Chat is disabled for this session
        </div>
      )}

      {/* ── Messages ──────────────────────────────────────────────────────── */}
      <ScrollArea className="flex-1" ref={scrollRef}>
        <div className="p-3 space-y-2">
          {visibleMessages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400">
              <MessageSquare className="h-8 w-8 mb-2" />
              <p className="text-sm">No messages yet</p>
              <p className="text-xs">Send a message to start the conversation</p>
            </div>
          )}

          <AnimatePresence initial={false}>
            {visibleMessages.map((msg, idx) => {
              const isAdmin = msg.userId === adminId
              const isSystem = msg.type === 'system'
              const showMuteBtn =
                !isAdmin && !isSystem && sessionStatus === 'live'

              return (
                <motion.div
                  key={msg.id || idx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {isSystem ? (
                    // System message
                    <div className="flex items-center justify-center py-1">
                      <div className="flex items-center gap-1.5 text-slate-400 text-[11px] bg-slate-100 px-3 py-1 rounded-full">
                        <Info className="h-3 w-3" />
                        {msg.message}
                        <span className="text-slate-300">
                          {formatTime(msg.timestamp)}
                        </span>
                      </div>
                    </div>
                  ) : isAdmin ? (
                    // Admin message - right-aligned with accent
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-1 mb-0.5">
                        <span className="text-[10px] text-slate-400">
                          {formatTime(msg.timestamp)}
                        </span>
                        <span className="text-[10px] font-medium text-blue-600 flex items-center gap-0.5">
                          <Shield className="h-2.5 w-2.5" />
                          {msg.userName}
                        </span>
                      </div>
                      <div className="bg-blue-600 text-white text-sm px-3 py-1.5 rounded-l-lg rounded-tr-lg max-w-[85%]">
                        {msg.message}
                      </div>
                    </div>
                  ) : (
                    // Patient message - left-aligned
                    <div className="flex flex-col items-start group">
                      <div className="flex items-center gap-1 mb-0.5">
                        <span className="text-[10px] font-medium text-slate-600">
                          {msg.userName}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatTime(msg.timestamp)}
                        </span>
                        {showMuteBtn && (
                          <button
                            className="opacity-0 group-hover:opacity-100 transition-opacity ml-1"
                            onClick={() => handleMuteUser(msg.userId)}
                            title={mutedUsers.has(msg.userId) ? 'Unmute' : 'Mute'}
                          >
                            {mutedUsers.has(msg.userId) ? (
                              <Volume2 className="h-3 w-3 text-green-500" />
                            ) : (
                              <VolumeX className="h-3 w-3 text-slate-400 hover:text-red-500" />
                            )}
                          </button>
                        )}
                      </div>
                      <div className="bg-slate-100 text-slate-800 text-sm px-3 py-1.5 rounded-r-lg rounded-tl-lg max-w-[85%]">
                        {msg.message}
                      </div>
                    </div>
                  )}
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      </ScrollArea>

      {/* ── Muted users indicator ─────────────────────────────────────────── */}
      {mutedUsers.size > 0 && (
        <div className="px-4 py-1.5 bg-red-50 border-t border-red-100 text-xs text-red-600 flex items-center gap-1.5">
          <VolumeX className="h-3 w-3" />
          {mutedUsers.size} user{mutedUsers.size > 1 ? 's' : ''} muted
          <Button
            variant="link"
            className="text-xs text-red-600 h-auto p-0 ml-1 underline"
            onClick={() => setMutedUsers(new Set())}
          >
            Unmute all
          </Button>
        </div>
      )}

      {/* ── Input Area ────────────────────────────────────────────────────── */}
      <div className="p-3 border-t">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            handleSendMessage()
          }}
        >
          <Input
            ref={inputRef}
            placeholder={
              !chatEnabled
                ? 'Chat is disabled'
                : sessionStatus === 'ended'
                  ? 'Session ended'
                  : 'Type a message...'
            }
            className="text-sm"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            disabled={!chatEnabled || sessionStatus === 'ended' || isSending}
          />
          <Button
            type="submit"
            size="icon"
            disabled={
              !chatEnabled ||
              !messageInput.trim() ||
              sessionStatus === 'ended' ||
              isSending
            }
            className="bg-blue-600 hover:bg-blue-700 shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  )
}
