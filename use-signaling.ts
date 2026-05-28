'use client'

import { io, Socket } from 'socket.io-client'
import { useEffect, useRef, useCallback } from 'react'
import { useConsultationStore } from '@/lib/consultation-store'

interface SignalingEventMap {
  // Session events
  'create-session': (data: { title: string; description?: string; maxParticipants?: number; chatEnabled?: boolean }) => void
  'join-session': (data: { sessionId: string }) => void
  'leave-session': (data: { sessionId: string }) => void
  'end-session': (data: { sessionId: string }) => void
  // Join request events
  'request-join': (data: { sessionId: string }) => void
  'approve-join': (data: { userId: string; sessionId: string }) => void
  'reject-join': (data: { userId: string; sessionId: string }) => void
  // WebRTC signaling events
  'offer': (data: { targetUserId: string; offer: RTCSessionDescriptionInit }) => void
  'answer': (data: { targetUserId: string; answer: RTCSessionDescriptionInit }) => void
  'ice-candidate': (data: { targetUserId: string; candidate: RTCIceCandidateInit }) => void
  // Chat events
  'chat-message': (data: { message: string; type?: string }) => void
  // Moderation events
  'mute-participant': (data: { userId: string; sessionId: string }) => void
  'remove-participant': (data: { userId: string; sessionId: string }) => void
  'toggle-chat': (data: { sessionId: string; enabled: boolean }) => void
}

// Server → Client event payload types
interface ServerEventPayloads {
  'session-created': { session: import('@/lib/consultation-store').LiveSession }
  'session-joined': { session: import('@/lib/consultation-store').LiveSession; participants: import('@/lib/consultation-store').Participant[] }
  'session-left': { sessionId: string }
  'session-ended': { sessionId: string }
  'participant-joined': { participant: import('@/lib/consultation-store').Participant }
  'participant-left': { participant: import('@/lib/consultation-store').Participant }
  'join-request': { request: import('@/lib/consultation-store').PendingRequest }
  'join-approved': { session: import('@/lib/consultation-store').LiveSession; participants: import('@/lib/consultation-store').Participant[] }
  'join-rejected': { sessionId: string; reason?: string }
  'offer': { fromUserId: string; offer: RTCSessionDescriptionInit }
  'answer': { fromUserId: string; answer: RTCSessionDescriptionInit }
  'ice-candidate': { fromUserId: string; candidate: RTCIceCandidateInit }
  'chat-message': { message: import('@/lib/consultation-store').ChatMessage }
  'participant-muted': { userId: string }
  'participant-removed': { userId: string }
  'chat-toggled': { enabled: boolean }
  'pending-queue-updated': { queue: import('@/lib/consultation-store').PendingRequest[] }
  'error': { message: string }
}

const SIGNALING_PORT = 3002

export function useSignaling() {
  const socketRef = useRef<Socket | null>(null)
  const isConnectedRef = useRef(false)

  const {
    consultationUser,
    consultationToken,
    setSession,
    setSessionStatus,
    setParticipants,
    addParticipant,
    removeParticipant,
    setPendingQueue,
    addPendingRequest,
    removePendingRequest,
    addChatMessage,
    setChatEnabled,
    setError,
  } = useConsultationStore()

  // ── Connect ──────────────────────────────────────────────────────────────

  const connect = useCallback(() => {
    if (socketRef.current?.connected) return

    const socket = io('/?XTransformPort=' + SIGNALING_PORT, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      transports: ['websocket', 'polling'],
      auth: {
        userId: consultationUser?.id,
        token: consultationToken,
      },
    })

    socketRef.current = socket

    // ── Connection lifecycle ──────────────────────────────────────────────

    socket.on('connect', () => {
      isConnectedRef.current = true
      // Re-emit auth on reconnect
      if (consultationUser && consultationToken) {
        socket.emit('authenticate', {
          userId: consultationUser.id,
          token: consultationToken,
        })
      }
    })

    socket.on('disconnect', (reason) => {
      isConnectedRef.current = false
      if (reason === 'io server disconnect') {
        // Server intentionally disconnected, try to reconnect
        socket.connect()
      }
    })

    socket.on('connect_error', (err) => {
      setError(`Connection error: ${err.message}`)
    })

    // ── Session events ────────────────────────────────────────────────────

    socket.on('session-created', (payload: ServerEventPayloads['session-created']) => {
      setSession(payload.session)
      setSessionStatus('waiting')
    })

    socket.on('session-joined', (payload: ServerEventPayloads['session-joined']) => {
      setSession(payload.session)
      setParticipants(payload.participants)
      setSessionStatus('live')
    })

    socket.on('session-left', (payload: ServerEventPayloads['session-left']) => {
      setSession(null)
      setParticipants([])
      setSessionStatus('idle')
    })

    socket.on('session-ended', (_payload: ServerEventPayloads['session-ended']) => {
      setSession(null)
      setParticipants([])
      setSessionStatus('ended')
    })

    // ── Participant events ────────────────────────────────────────────────

    socket.on('participant-joined', (payload: ServerEventPayloads['participant-joined']) => {
      addParticipant(payload.participant)
    })

    socket.on('participant-left', (payload: ServerEventPayloads['participant-left']) => {
      removeParticipant(payload.participant.userId)
    })

    // ── Join request events ───────────────────────────────────────────────

    socket.on('join-request', (payload: ServerEventPayloads['join-request']) => {
      addPendingRequest(payload.request)
    })

    socket.on('join-approved', (payload: ServerEventPayloads['join-approved']) => {
      setSession(payload.session)
      setParticipants(payload.participants)
      setSessionStatus('live')
    })

    socket.on('join-rejected', (_payload: ServerEventPayloads['join-rejected']) => {
      setSessionStatus('idle')
      setError('Your join request was rejected.')
    })

    socket.on('pending-queue-updated', (payload: ServerEventPayloads['pending-queue-updated']) => {
      setPendingQueue(payload.queue)
    })

    // ── WebRTC signaling events ───────────────────────────────────────────
    // These are dispatched as custom events so the useWebRTC hook can pick them up

    socket.on('offer', (payload: ServerEventPayloads['offer']) => {
      window.dispatchEvent(
        new CustomEvent('webrtc-offer', {
          detail: { fromUserId: payload.fromUserId, offer: payload.offer },
        })
      )
    })

    socket.on('answer', (payload: ServerEventPayloads['answer']) => {
      window.dispatchEvent(
        new CustomEvent('webrtc-answer', {
          detail: { fromUserId: payload.fromUserId, answer: payload.answer },
        })
      )
    })

    socket.on('ice-candidate', (payload: ServerEventPayloads['ice-candidate']) => {
      window.dispatchEvent(
        new CustomEvent('webrtc-ice-candidate', {
          detail: { fromUserId: payload.fromUserId, candidate: payload.candidate },
        })
      )
    })

    // ── Chat events ───────────────────────────────────────────────────────

    socket.on('chat-message', (payload: ServerEventPayloads['chat-message']) => {
      addChatMessage(payload.message)
    })

    socket.on('chat-toggled', (payload: ServerEventPayloads['chat-toggled']) => {
      setChatEnabled(payload.enabled)
    })

    // ── Moderation events ─────────────────────────────────────────────────

    socket.on('participant-muted', (_payload: ServerEventPayloads['participant-muted']) => {
      // Could show a toast or notification
    })

    socket.on('participant-removed', (payload: ServerEventPayloads['participant-removed']) => {
      removeParticipant(payload.userId)
    })

    // ── Error events ──────────────────────────────────────────────────────

    socket.on('error', (payload: ServerEventPayloads['error']) => {
      setError(payload.message)
    })
  }, [
    consultationUser,
    consultationToken,
    setSession,
    setSessionStatus,
    setParticipants,
    addParticipant,
    removeParticipant,
    setPendingQueue,
    addPendingRequest,
    addChatMessage,
    setChatEnabled,
    setError,
  ])

  // ── Disconnect ────────────────────────────────────────────────────────────

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.removeAllListeners()
      socketRef.current.disconnect()
      socketRef.current = null
      isConnectedRef.current = false
    }
  }, [])

  // ── Emit Event ────────────────────────────────────────────────────────────

  const emitEvent = useCallback(
    <K extends keyof SignalingEventMap>(event: K, ...args: Parameters<SignalingEventMap[K]>) => {
      if (!socketRef.current?.connected) {
        setError('Not connected to signaling server')
        return
      }
      socketRef.current.emit(event as string, ...args)
    },
    [setError]
  )

  // ── Convenience emitters ──────────────────────────────────────────────────

  const createSession = useCallback(
    (data: Parameters<SignalingEventMap['create-session']>[0]) => emitEvent('create-session', data),
    [emitEvent]
  )

  const joinSession = useCallback(
    (data: Parameters<SignalingEventMap['join-session']>[0]) => emitEvent('join-session', data),
    [emitEvent]
  )

  const leaveSession = useCallback(
    (data: Parameters<SignalingEventMap['leave-session']>[0]) => emitEvent('leave-session', data),
    [emitEvent]
  )

  const endSession = useCallback(
    (data: Parameters<SignalingEventMap['end-session']>[0]) => emitEvent('end-session', data),
    [emitEvent]
  )

  const requestJoin = useCallback(
    (data: Parameters<SignalingEventMap['request-join']>[0]) => emitEvent('request-join', data),
    [emitEvent]
  )

  const approveJoin = useCallback(
    (data: Parameters<SignalingEventMap['approve-join']>[0]) => emitEvent('approve-join', data),
    [emitEvent]
  )

  const rejectJoin = useCallback(
    (data: Parameters<SignalingEventMap['reject-join']>[0]) => emitEvent('reject-join', data),
    [emitEvent]
  )

  const sendOffer = useCallback(
    (data: Parameters<SignalingEventMap['offer']>[0]) => emitEvent('offer', data),
    [emitEvent]
  )

  const sendAnswer = useCallback(
    (data: Parameters<SignalingEventMap['answer']>[0]) => emitEvent('answer', data),
    [emitEvent]
  )

  const sendIceCandidate = useCallback(
    (data: Parameters<SignalingEventMap['ice-candidate']>[0]) => emitEvent('ice-candidate', data),
    [emitEvent]
  )

  const sendChatMessage = useCallback(
    (data: Parameters<SignalingEventMap['chat-message']>[0]) => emitEvent('chat-message', data),
    [emitEvent]
  )

  const muteParticipant = useCallback(
    (data: Parameters<SignalingEventMap['mute-participant']>[0]) => emitEvent('mute-participant', data),
    [emitEvent]
  )

  const removeParticipantAction = useCallback(
    (data: Parameters<SignalingEventMap['remove-participant']>[0]) => emitEvent('remove-participant', data),
    [emitEvent]
  )

  const toggleChat = useCallback(
    (data: Parameters<SignalingEventMap['toggle-chat']>[0]) => emitEvent('toggle-chat', data),
    [emitEvent]
  )

  // ── Cleanup on unmount ────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      disconnect()
    }
  }, [disconnect])

  return {
    connect,
    disconnect,
    emitEvent,
    createSession,
    joinSession,
    leaveSession,
    endSession,
    requestJoin,
    approveJoin,
    rejectJoin,
    sendOffer,
    sendAnswer,
    sendIceCandidate,
    sendChatMessage,
    muteParticipant,
    removeParticipant: removeParticipantAction,
    toggleChat,
    isConnected: isConnectedRef,
  }
}
