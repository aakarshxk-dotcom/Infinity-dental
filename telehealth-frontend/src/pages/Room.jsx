import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { io } from 'socket.io-client'
import Peer from 'simple-peer'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Video, VideoOff, Mic, MicOff, PhoneOff, Loader2, AlertCircle, Users, MessageSquare, Send, X } from 'lucide-react'

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
}

const TURN_URL = import.meta.env.VITE_TURN_URL
const TURN_USERNAME = import.meta.env.VITE_TURN_USERNAME
const TURN_CREDENTIAL = import.meta.env.VITE_TURN_CREDENTIAL

if (TURN_URL) {
  ICE_SERVERS.iceServers.push({
    urls: TURN_URL,
    username: TURN_USERNAME,
    credential: TURN_CREDENTIAL,
  })
}

const WS_URL = import.meta.env.VITE_WS_URL || ''

export default function Room() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { user, token } = useAuth()
  const [roomInfo, setRoomInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cameraReady, setCameraReady] = useState(false)
  const [videoOn, setVideoOn] = useState(true)
  const [audioOn, setAudioOn] = useState(true)
  const [participants, setParticipants] = useState([])
  const [remoteStreams, setRemoteStreams] = useState([])
  const [chatMessages, setChatMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [showChat, setShowChat] = useState(false)
  const [connecting, setConnecting] = useState(false)

  const localVideoRef = useRef(null)
  const localStreamRef = useRef(null)
  const peersRef = useRef({})
  const socketRef = useRef(null)
  const chatEndRef = useRef(null)

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [chatMessages])

  useEffect(() => {
    if (!user) return
    const fetchRoom = async () => {
      try {
        const res = await api.get(`/api/rooms/${roomId}`)
        setRoomInfo(res.data)
        setLoading(false)
      } catch (err) {
        setError(err.response?.data?.error || 'Room not found')
        setLoading(false)
      }
    }
    fetchRoom()
  }, [roomId, user])

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      localStreamRef.current = stream
      if (localVideoRef.current) localVideoRef.current.srcObject = stream
      setCameraReady(true)
      return stream
    } catch {
      setError('Camera/microphone access denied')
      return null
    }
  }, [])

  const connectToRoom = useCallback(async () => {
    setConnecting(true)
    const stream = await startCamera()
    if (!stream) { setConnecting(false); return }

    const socket = io(WS_URL || undefined, {
      auth: { token },
      transports: ['websocket', 'polling'],
    })
    socketRef.current = socket

    const myId = user._id || user.id

    socket.on('connect', () => {
      socket.emit('create-session', {
        userId: myId,
        name: user.name,
        title: roomInfo?.reason || 'Consultation',
        maxParticipants: 4,
      })
    })

    socket.on('session-created', (data) => {
      const sid = data.session?.roomId || roomId
      socket.emit('join-session', { roomId: sid, userId: myId, name: user.name })
      setConnecting(false)
    })

    socket.on('session-joined', (data) => {
      setParticipants(data.participants || [])
      data.participants?.forEach(p => {
        if (p.userId !== myId && !peersRef.current[p.userId]) {
          createPeer(p.userId, socket, stream, true)
        }
      })
    })

    socket.on('participant-joined', (data) => {
      setParticipants(prev => prev.find(p => p.userId === data.userId) ? prev : [...prev, data])
      if (data.userId !== myId && !peersRef.current[data.userId]) {
        createPeer(data.userId, socket, stream, true)
      }
    })

    socket.on('participant-left', (data) => {
      setParticipants(prev => prev.filter(p => p.userId !== data.userId))
      if (peersRef.current[data.userId]) {
        peersRef.current[data.userId].destroy()
        delete peersRef.current[data.userId]
      }
      setRemoteStreams(prev => prev.filter(s => s.id !== data.userId))
    })

    socket.on('signal', (data) => {
      const { from, signal } = data
      if (peersRef.current[from]) {
        peersRef.current[from].signal(signal)
      } else {
        const peer = createPeer(from, socket, stream, false)
        peer.signal(signal)
      }
    })

    socket.on('chat-message', (msg) => {
      setChatMessages(prev => [...prev, msg])
    })

    socket.on('session-ended', () => {
      toast('Session ended by host')
      cleanup()
      navigate('/dashboard')
    })
  }, [roomId, user, token, roomInfo])

  function createPeer(targetUserId, socket, stream, initiator) {
    const peer = new Peer({
      initiator,
      trickle: false,
      stream,
      config: ICE_SERVERS,
    })

    peer.on('signal', (signal) => {
      socket.emit('signal', { to: targetUserId, signal })
    })

    peer.on('stream', (remoteStream) => {
      setRemoteStreams(prev => {
        if (prev.find(s => s.id === targetUserId)) return prev
        remoteStream.id = targetUserId
        return [...prev, remoteStream]
      })
    })

    peer.on('error', () => {
      delete peersRef.current[targetUserId]
    })

    peersRef.current[targetUserId] = peer
    return peer
  }

  const cleanup = useCallback(() => {
    Object.values(peersRef.current).forEach(p => p.destroy())
    peersRef.current = {}
    localStreamRef.current?.getTracks().forEach(t => t.stop())
    localStreamRef.current = null
    socketRef.current?.disconnect()
    socketRef.current = null
    setCameraReady(false)
  }, [])

  const handleLeave = () => {
    socketRef.current?.emit('leave-session', { sessionId: roomId })
    cleanup()
    navigate(roomInfo?.isAdmin ? '/admin' : '/dashboard')
  }

  const toggleVideo = () => {
    localStreamRef.current?.getVideoTracks().forEach(t => t.enabled = !t.enabled)
    setVideoOn(prev => !prev)
  }

  const toggleAudio = () => {
    localStreamRef.current?.getAudioTracks().forEach(t => t.enabled = !t.enabled)
    setAudioOn(prev => !prev)
  }

  const sendMessage = () => {
    if (!chatInput.trim()) return
    const msg = { userId: user._id || user.id, name: user.name, message: chatInput.trim(), timestamp: Date.now() }
    socketRef.current?.emit('chat-message', msg)
    setChatMessages(prev => [...prev, msg])
    setChatInput('')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
      </div>
    )
  }

  if (error && !roomInfo) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4">
        <div className="card max-w-md w-full p-8 text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-gray-900 mb-2">Cannot Join Room</h2>
          <p className="text-gray-500 text-sm mb-6">{error}</p>
          <button onClick={() => navigate('/dashboard')} className="btn-secondary text-sm">Back to Dashboard</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <header className="flex items-center justify-between px-4 py-2 bg-gray-800/50 border-b border-gray-700/30">
        <div className="flex items-center gap-3 text-sm">
          <Users className="w-4 h-4 text-gray-400" />
          <span className="text-gray-400">{participants.length} in room</span>
          {roomInfo?.reason && <span className="text-gray-500 hidden sm:inline">| {roomInfo.reason}</span>}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowChat(!showChat)} className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors">
            <MessageSquare className="w-4 h-4" />
          </button>
          <button onClick={handleLeave} className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
            <PhoneOff className="w-4 h-4" /> Leave
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className={`flex-1 grid gap-2 p-2 ${showChat ? '' : ''}`}
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          <div className="relative rounded-xl overflow-hidden bg-gray-800 border border-gray-700/50">
            <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover min-h-[300px]" />
            {!cameraReady && (
              <div className="absolute inset-0 flex items-center justify-center">
                {connecting ? (
                  <Loader2 className="w-6 h-6 text-primary-400 animate-spin" />
                ) : (
                  <button onClick={connectToRoom} className="btn-primary flex items-center gap-2">
                    <Video className="w-4 h-4" /> Join Room
                  </button>
                )}
              </div>
            )}
            {cameraReady && <span className="absolute bottom-2 left-2 text-xs bg-gray-900/70 text-gray-300 px-2 py-0.5 rounded">{user?.name} (You)</span>}
          </div>
          {remoteStreams.map(s => (
            <div key={s.id} className="relative rounded-xl overflow-hidden bg-gray-800 border border-gray-700/50">
              <RemoteVideo stream={s} />
              <span className="absolute bottom-2 left-2 text-xs bg-gray-900/70 text-gray-300 px-2 py-0.5 rounded">
                {participants.find(p => p.userId === s.id)?.name || 'Participant'}
              </span>
            </div>
          ))}
        </div>

        {showChat && (
          <div className="w-72 bg-gray-800/50 border-l border-gray-700/30 flex flex-col">
            <div className="flex items-center justify-between px-3 py-2 border-b border-gray-700/30">
              <span className="text-sm font-medium text-gray-300">Chat</span>
              <button onClick={() => setShowChat(false)} className="p-1 text-gray-500 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {chatMessages.length === 0 && <p className="text-gray-500 text-xs text-center pt-8">No messages</p>}
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex flex-col ${msg.userId === (user?._id || user?.id) ? 'items-end' : ''}`}>
                  <span className="text-xs text-gray-500">{msg.userId === (user?._id || user?.id) ? 'You' : msg.name}</span>
                  <div className={`rounded-lg px-3 py-1.5 text-sm max-w-[85%] break-words ${
                    msg.userId === (user?._id || user?.id) ? 'bg-primary-600 text-white' : 'bg-gray-700 text-gray-200'
                  }`}>{msg.message}</div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="p-3 border-t border-gray-700/30 flex gap-2">
              <input value={chatInput} onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()}
                placeholder="Type..." className="flex-1 bg-gray-700 border-gray-600 rounded-lg px-3 py-1.5 text-sm text-white placeholder:text-gray-500 outline-none" />
              <button onClick={sendMessage} className="p-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700"><Send className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>

      {cameraReady && (
        <div className="flex items-center justify-center gap-3 px-4 py-3 bg-gray-800/80 border-t border-gray-700/30">
          <button onClick={toggleAudio}
            className={`p-3 rounded-full transition-colors ${!audioOn ? 'bg-red-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
            {audioOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>
          <button onClick={handleLeave} className="p-3 rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors">
            <PhoneOff className="w-5 h-5" />
          </button>
          <button onClick={toggleVideo}
            className={`p-3 rounded-full transition-colors ${!videoOn ? 'bg-red-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
            {videoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>
        </div>
      )}
    </div>
  )
}

function RemoteVideo({ stream }) {
  const ref = useRef(null)
  useEffect(() => { if (ref.current) ref.current.srcObject = stream }, [stream])
  return <video ref={ref} autoPlay playsInline className="w-full h-full object-cover min-h-[300px]" />
}
