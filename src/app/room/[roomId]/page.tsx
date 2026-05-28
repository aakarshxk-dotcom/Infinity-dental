'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { io, Socket } from 'socket.io-client'
import { motion } from 'framer-motion'
import {
  Video, VideoOff, Mic, MicOff, PhoneOff, Loader2, AlertCircle, RefreshCw,
  Users, Wifi, WifiOff, MessageSquare, Send, X, User as UserIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'

const SIGNALING_URL = process.env.NEXT_PUBLIC_SIGNALING_URL || 'http://localhost:3002'
const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
}

interface ChatMsg {
  id: string
  userId: string
  name: string
  message: string
  timestamp: number
}

interface Participant {
  userId: string
  name: string
  role: string
  status: string
}

function generateId() {
  return Math.random().toString(36).substring(2, 9)
}

export default function RoomPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session, status: sessionStatus } = useSession()
  const roomId = params.roomId as string

  const socketRef = useRef<Socket | null>(null)
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map())
  const localStreamRef = useRef<MediaStream | null>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  const [roomInfo, setRoomInfo] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [connected, setConnected] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [videoOn, setVideoOn] = useState(true)
  const [audioOn, setAudioOn] = useState(true)
  const [participants, setParticipants] = useState<Participant[]>([])
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map())
  const [sessionLive, setSessionLive] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([])
  const [chatInput, setChatInput] = useState('')
  const [showChat, setShowChat] = useState(false)
  const [roomStatus, setRoomStatus] = useState<'idle' | 'joined' | 'live' | 'ended'>('idle')

  const userId = session?.user?.id || `guest-${generateId()}`
  const userName = session?.user?.name || 'Anonymous'
  const userEmail = session?.user?.email || ''
  const isAdmin = (session?.user as any)?.role === 'ADMIN'

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  useEffect(() => {
    if (sessionStatus === 'unauthenticated') {
      router.push('/login')
      return
    }
    if (sessionStatus !== 'authenticated') return

    const fetchRoom = async () => {
      try {
        const res = await fetch(`/api/rooms/${roomId}`)
        if (!res.ok) {
          if (res.status === 401) { router.push('/login'); return }
          if (res.status === 404) { setError('Room not found'); return }
          if (res.status === 403) { setError('You do not have access to this room'); return }
          throw new Error('Failed to fetch room')
        }
        const data = await res.json()
        setRoomInfo(data)
        setLoading(false)
      } catch (err: any) {
        setError(err.message || 'Failed to load room')
        setLoading(false)
      }
    }
    fetchRoom()
  }, [roomId, sessionStatus, router])

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      localStreamRef.current = stream
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream
      }
      setCameraReady(true)
      return stream
    } catch {
      setError('Camera/microphone access denied. Please grant permissions.')
      return null
    }
  }, [])

  const createPeerConnection = useCallback((remoteUserId: string, stream: MediaStream) => {
    const existing = peersRef.current.get(remoteUserId)
    if (existing) { existing.close(); peersRef.current.delete(remoteUserId) }

    const pc = new RTCPeerConnection(ICE_SERVERS)
    peersRef.current.set(remoteUserId, pc)

    stream.getTracks().forEach(track => pc.addTrack(track, stream))

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current?.emit('ice-candidate', {
          roomId, targetUserId: remoteUserId, candidate: event.candidate.toJSON(), fromUserId: userId,
        })
      }
    }

    pc.ontrack = (event) => {
      if (event.streams[0]) {
        setRemoteStreams(prev => { const next = new Map(prev); next.set(remoteUserId, event.streams[0]!); return next })
      }
    }

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        peersRef.current.delete(remoteUserId)
        setRemoteStreams(prev => { const next = new Map(prev); next.delete(remoteUserId); return next })
      }
    }

    return pc
  }, [roomId, userId])

  const connectToRoom = useCallback(async () => {
    const stream = await startCamera()
    if (!stream) return

    const socket = io(SIGNALING_URL, {
      transports: ['websocket', 'polling'],
      auth: { userId, name: userName, email: userEmail },
    })
    socketRef.current = socket

    socket.on('connect', () => {
      setConnected(true)
      socket.emit('create-session', {
        userId, name: userName, title: roomInfo?.service || 'Consultation',
        description: `${roomInfo?.patientName} - ${roomInfo?.service}`,
        maxParticipants: 4, roomId,
      })
    })

    socket.on('session-created', (data: any) => {
      setRoomStatus('joined')
      socket.emit('join-session', { roomId: data.session?.roomId || roomId, userId, name: userName })
    })

    socket.on('session-joined', (data: any) => {
      setRoomStatus('live')
      setSessionLive(true)
      setParticipants(data.participants || [])
      data.participants?.forEach((p: Participant) => {
        if (p.userId !== userId && !peersRef.current.has(p.userId)) {
          const pc = createPeerConnection(p.userId, stream)
          pc.createOffer().then(offer => {
            pc.setLocalDescription(offer)
            socket.emit('offer', { roomId, targetUserId: p.userId, sdp: offer, fromUserId: userId })
          }).catch(console.error)
        }
      })
    })

    socket.on('participant-joined', (data: Participant) => {
      setParticipants(prev => {
        if (prev.find(p => p.userId === data.userId)) return prev
        return [...prev, data]
      })
      if (data.userId !== userId) {
        const pc = createPeerConnection(data.userId, stream)
        pc.createOffer().then(offer => {
          pc.setLocalDescription(offer)
          socket.emit('offer', { roomId, targetUserId: data.userId, sdp: offer, fromUserId: userId })
        }).catch(console.error)
      }
    })

    socket.on('participant-left', (data: { userId: string }) => {
      setParticipants(prev => prev.filter(p => p.userId !== data.userId))
      peersRef.current.get(data.userId)?.close()
      peersRef.current.delete(data.userId)
      setRemoteStreams(prev => { const next = new Map(prev); next.delete(data.userId); return next })
    })

    socket.on('offer', async (data: { fromUserId: string; sdp: RTCSessionDescriptionInit }) => {
      if (data.fromUserId === userId) return
      let pc = peersRef.current.get(data.fromUserId)
      if (!pc) {
        pc = createPeerConnection(data.fromUserId, stream)
      }
      await pc.setRemoteDescription(new RTCSessionDescription(data.sdp))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      socket.emit('answer', { roomId, targetUserId: data.fromUserId, sdp: answer, fromUserId: userId })
    })

    socket.on('answer', async (data: { fromUserId: string; sdp: RTCSessionDescriptionInit }) => {
      const pc = peersRef.current.get(data.fromUserId)
      if (pc && pc.currentLocalDescription && !pc.remoteDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.sdp))
      }
    })

    socket.on('ice-candidate', async (data: { fromUserId: string; candidate: RTCIceCandidateInit }) => {
      const pc = peersRef.current.get(data.fromUserId)
      if (pc) {
        try { await pc.addIceCandidate(new RTCIceCandidate(data.candidate)) } catch {}
      }
    })

    socket.on('session-live', () => setSessionLive(true))

    socket.on('session-ended', () => {
      setRoomStatus('ended')
      setSessionLive(false)
      cleanup()
    })

    socket.on('chat-message', (msg: ChatMsg) => {
      setChatMessages(prev => [...prev, msg])
    })

    socket.on('disconnect', () => {
      setConnected(false)
    })

    socket.on('connect_error', (err) => {
      setError(`Signaling server connection failed: ${err.message}. Make sure the signaling server is running on port 3002.`)
    })
  }, [roomId, userId, userName, roomInfo, startCamera, createPeerConnection])

  const cleanup = useCallback(() => {
    peersRef.current.forEach(pc => pc.close())
    peersRef.current.clear()
    localStreamRef.current?.getTracks().forEach(t => t.stop())
    localStreamRef.current = null
    socketRef.current?.removeAllListeners()
    socketRef.current?.disconnect()
    socketRef.current = null
    setConnected(false)
    setCameraReady(false)
    setRemoteStreams(new Map())
    setParticipants([])
  }, [])

  const handleLeave = useCallback(() => {
    socketRef.current?.emit('leave-session', { sessionId: roomId })
    cleanup()
    router.push(isAdmin ? '/admin' : '/dashboard')
  }, [roomId, cleanup, router, isAdmin])

  const toggleVideo = useCallback(() => {
    localStreamRef.current?.getVideoTracks().forEach(t => t.enabled = !t.enabled)
    setVideoOn(prev => !prev)
  }, [])

  const toggleAudio = useCallback(() => {
    localStreamRef.current?.getAudioTracks().forEach(t => t.enabled = !t.enabled)
    setAudioOn(prev => !prev)
  }, [])

  const sendChatMessage = useCallback(() => {
    if (!chatInput.trim()) return
    const msg: ChatMsg = { id: generateId(), userId, name: userName, message: chatInput.trim(), timestamp: Date.now() }
    socketRef.current?.emit('chat-message', { roomId, userId, name: userName, message: chatInput.trim() })
    setChatMessages(prev => [...prev, msg])
    setChatInput('')
  }, [chatInput, roomId, userId, userName])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
          <p className="text-white/60 text-sm">Loading room...</p>
        </div>
      </div>
    )
  }

  if (error && !roomInfo) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4">
        <Card className="max-w-md w-full p-8 text-center bg-slate-800 border-slate-700">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Room Error</h2>
          <p className="text-slate-400 text-sm mb-6">{error}</p>
          <Button onClick={() => router.push('/dashboard')} variant="outline" className="border-slate-600 text-slate-300">
            Back to Dashboard
          </Button>
        </Card>
      </div>
    )
  }

  const streams = Array.from(remoteStreams.entries())

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-slate-800/80 border-b border-slate-700/50">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'} ${connected ? 'animate-pulse' : ''}`} />
            <span className="text-xs text-slate-400">{connected ? 'Connected' : 'Disconnected'}</span>
          </div>
          <Badge variant="outline" className="border-slate-600 text-slate-300 text-xs">
            <Users className="w-3 h-3 mr-1" />
            {participants.length}
          </Badge>
          <Badge variant="outline" className="border-slate-600 text-slate-300 text-xs">
            {roomInfo?.service || 'Consultation'}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setShowChat(!showChat)}
            className="text-slate-400 hover:text-white hover:bg-slate-700">
            <MessageSquare className="w-4 h-4" />
          </Button>
          <Button variant="destructive" size="sm" onClick={handleLeave} className="bg-red-600 hover:bg-red-700">
            <PhoneOff className="w-4 h-4 mr-2" />
            Leave
          </Button>
        </div>
      </header>

      {/* Video Grid */}
      <div className="flex-1 flex overflow-hidden">
        <div className={`flex-1 grid gap-2 p-2 ${showChat ? '' : ''} auto-rows-fr`}
          style={{ gridTemplateColumns: `repeat(auto-fit, minmax(320px, 1fr))` }}>
          {/* Local video */}
          <div className="relative rounded-xl overflow-hidden bg-slate-800/60 border border-slate-700/50">
            <video ref={localVideoRef} autoPlay playsInline muted
              className="w-full h-full object-cover" />
            {!cameraReady && (
              <div className="absolute inset-0 flex items-center justify-center">
                {!error ? (
                  <Button onClick={connectToRoom} className="bg-blue-600 hover:bg-blue-700 gap-2">
                    <Video className="w-4 h-4" />
                    Join Room
                  </Button>
                ) : (
                  <div className="text-center p-4">
                    <p className="text-red-400 text-sm mb-3">{error}</p>
                    <Button variant="outline" onClick={() => { setError(''); connectToRoom() }}
                      className="border-slate-600 text-slate-300">
                      <RefreshCw className="w-4 h-4 mr-2" /> Retry
                    </Button>
                  </div>
                )}
              </div>
            )}
            {cameraReady && (
              <div className="absolute bottom-2 left-2">
                <Badge className="bg-slate-900/70 text-xs text-slate-300 border-0">{userName} (You)</Badge>
              </div>
            )}
          </div>

          {/* Remote videos */}
          {streams.map(([remoteUserId, stream]) => (
            <div key={remoteUserId} className="relative rounded-xl overflow-hidden bg-slate-800/60 border border-slate-700/50">
              <RemoteVideo stream={stream} />
              <div className="absolute bottom-2 left-2">
                <Badge className="bg-slate-900/70 text-xs text-slate-300 border-0">
                  {participants.find(p => p.userId === remoteUserId)?.name || 'Participant'}
                </Badge>
              </div>
            </div>
          ))}
        </div>

        {/* Chat panel */}
        {showChat && (
          <div className="w-80 flex-shrink-0 bg-slate-800/80 border-l border-slate-700/50 flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50">
              <h3 className="text-sm font-semibold text-white">Chat</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowChat(false)}
                className="text-slate-400 hover:text-white h-7 w-7 p-0">
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {chatMessages.length === 0 && (
                <p className="text-slate-500 text-xs text-center pt-8">No messages yet</p>
              )}
              {chatMessages.map(msg => (
                <div key={msg.id} className={`flex flex-col ${msg.userId === userId ? 'items-end' : ''}`}>
                  <span className="text-xs text-slate-500 mb-0.5">{msg.userId === userId ? 'You' : msg.name}</span>
                  <div className={`rounded-lg px-3 py-2 text-sm max-w-[90%] break-words ${
                    msg.userId === userId ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-200'
                  }`}>{msg.message}</div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="p-3 border-t border-slate-700/50 flex gap-2">
              <Input value={chatInput} onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendChatMessage()}
                placeholder="Type a message..." className="bg-slate-700 border-slate-600 text-sm text-white placeholder:text-slate-400"
              />
              <Button size="sm" onClick={sendChatMessage} className="bg-blue-600 hover:bg-blue-700">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      {cameraReady && (
        <div className="flex items-center justify-center gap-3 px-4 py-4 bg-slate-800/90 border-t border-slate-700/50">
          <Button variant="outline" size="sm" onClick={toggleAudio}
            className={`rounded-full w-12 h-12 p-0 ${!audioOn ? 'bg-red-600 border-red-600 text-white' : 'border-slate-600 text-slate-300 hover:text-white'}`}>
            {audioOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </Button>
          <Button variant="destructive" size="sm" onClick={handleLeave}
            className="rounded-full w-12 h-12 p-0 bg-red-600 hover:bg-red-700">
            <PhoneOff className="w-5 h-5" />
          </Button>
          <Button variant="outline" size="sm" onClick={toggleVideo}
            className={`rounded-full w-12 h-12 p-0 ${!videoOn ? 'bg-red-600 border-red-600 text-white' : 'border-slate-600 text-slate-300 hover:text-white'}`}>
            {videoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </Button>
        </div>
      )}
    </div>
  )
}

function RemoteVideo({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [stream])
  return <video ref={ref} autoPlay playsInline className="w-full h-full object-cover" />
}
