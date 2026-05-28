'use client'

import { useRef, useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  MonitorUp,
  MonitorOff,
  Radio,
  CircleOff,
  Users,
  Wifi,
  WifiOff,
  Maximize2,
  Minimize2,
  User,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useConsultationStore } from '@/lib/consultation-store'
import { useWebRTC } from '@/hooks/use-webrtc'
import { useSignaling } from '@/hooks/use-signaling'

interface AdminVideoBroadcasterProps {
  sessionId: string
  sessionStatus: 'waiting' | 'live' | 'ended'
  onGoLive: () => void
  onEndSession: () => void
}

export default function AdminVideoBroadcaster({
  sessionId,
  sessionStatus,
  onGoLive,
  onEndSession,
}: AdminVideoBroadcasterProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const [expandedPatient, setExpandedPatient] = useState<string | null>(null)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [connectionQuality, setConnectionQuality] = useState<'good' | 'fair' | 'poor'>('good')
  const screenStreamRef = useRef<MediaStream | null>(null)

  const {
    localStream,
    remoteStreams,
    participants,
    isVideoOn,
    isAudioOn,
    currentSession,
  } = useConsultationStore()

  const {
    startCamera,
    stopCamera,
    toggleVideo,
    toggleAudio,
    createOffer,
    closeAllConnections,
  } = useWebRTC()

  const { sendOffer, sendIceCandidate, isConnected } = useSignaling()

  // Attach local stream to video element
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  // Listen for local ICE candidates from WebRTC hook and forward via signaling
  useEffect(() => {
    const handleLocalIceCandidate = (event: Event) => {
      const { targetUserId, candidate } = (event as CustomEvent).detail
      sendIceCandidate({ targetUserId, candidate })
    }

    const handleSendOffer = (event: Event) => {
      const { targetUserId, offer } = (event as CustomEvent).detail
      sendOffer({ targetUserId, offer })
    }

    window.addEventListener('webrtc-local-ice-candidate', handleLocalIceCandidate)
    window.addEventListener('webrtc-send-offer', handleSendOffer)

    return () => {
      window.removeEventListener('webrtc-local-ice-candidate', handleLocalIceCandidate)
      window.removeEventListener('webrtc-send-offer', handleSendOffer)
    }
  }, [sendIceCandidate, sendOffer])

  // Monitor connection quality
  useEffect(() => {
    if (sessionStatus !== 'live') return
    const interval = setInterval(() => {
      const streams = remoteStreams as Map<string, MediaStream>
      if (streams.size === 0) {
        setConnectionQuality('good')
        return
      }
      // Simple heuristic: if we have streams, quality is at least fair
      setConnectionQuality(streams.size > 5 ? 'fair' : 'good')
    }, 5000)
    return () => clearInterval(interval)
  }, [sessionStatus, remoteStreams])

  // Create offers to all participants when going live
  const broadcastToAll = useCallback(async () => {
    for (const participant of participants) {
      if (participant.userId !== useConsultationStore.getState().consultationUser?.id) {
        try {
          const offer = await createOffer(participant.userId)
          sendOffer({ targetUserId: participant.userId, offer })
        } catch {
          // Error handled in hook
        }
      }
    }
  }, [participants, createOffer, sendOffer])

  const handleGoLive = useCallback(async () => {
    try {
      if (!localStream) {
        await startCamera()
      }
      onGoLive()
      // Small delay to allow session status to update before broadcasting
      setTimeout(() => broadcastToAll(), 500)
    } catch {
      // Error handled in hook
    }
  }, [localStream, startCamera, onGoLive, broadcastToAll])

  const handleEndSession = useCallback(() => {
    closeAllConnections()
    stopCamera()
    onEndSession()
  }, [closeAllConnections, stopCamera, onEndSession])

  const handleToggleScreenShare = useCallback(async () => {
    if (isScreenSharing && screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop())
      screenStreamRef.current = null
      setIsScreenSharing(false)
      // Switch back to camera
      if (!localStream) {
        await startCamera()
      }
    } else {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        })
        screenStreamRef.current = screenStream

        // When screen share stops (user clicks browser stop button)
        screenStream.getVideoTracks()[0].onended = () => {
          screenStreamRef.current = null
          setIsScreenSharing(false)
          if (!localStream) {
            startCamera()
          }
        }

        setIsScreenSharing(true)

        // Attach screen share to video element
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream
        }
      } catch {
        // User cancelled or not supported
      }
    }
  }, [isScreenSharing, localStream, startCamera])

  const remoteStreamEntries = Array.from((remoteStreams as Map<string, MediaStream>).entries())
  const maxParticipants = currentSession?.maxParticipants || 10
  const connectedCount = participants.filter((p) => p.status === 'approved').length

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* ── Main Video Area ──────────────────────────────────────────────── */}
      <Card className="relative flex-1 bg-slate-950 border-slate-800 overflow-hidden min-h-[300px]">
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />

        {/* No stream placeholder */}
        {!localStream && !isScreenSharing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <Video className="h-16 w-16 text-slate-600" />
            </motion.div>
            <p className="text-slate-500 mt-3 text-sm">Camera is off</p>
          </div>
        )}

        {/* Status overlay */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <Badge
            variant={sessionStatus === 'live' ? 'default' : 'secondary'}
            className={
              sessionStatus === 'live'
                ? 'bg-red-600 text-white animate-pulse'
                : sessionStatus === 'waiting'
                  ? 'bg-amber-500 text-white'
                  : 'bg-slate-600 text-white'
            }
          >
            {sessionStatus === 'live' ? (
              <><Radio className="h-3 w-3 mr-1" /> LIVE</>
            ) : sessionStatus === 'waiting' ? (
              <><CircleOff className="h-3 w-3 mr-1" /> WAITING</>
            ) : (
              <><CircleOff className="h-3 w-3 mr-1" /> ENDED</>
            )}
          </Badge>

          {sessionStatus === 'live' && (
            <Badge variant="outline" className="bg-black/50 text-white border-slate-700">
              <Users className="h-3 w-3 mr-1" />
              {connectedCount}/{maxParticipants}
            </Badge>
          )}
        </div>

        {/* Connection quality */}
        {sessionStatus === 'live' && (
          <div className="absolute top-3 right-3">
            <Badge
              variant="outline"
              className={`bg-black/50 border-slate-700 ${
                connectionQuality === 'good'
                  ? 'text-green-400'
                  : connectionQuality === 'fair'
                    ? 'text-yellow-400'
                    : 'text-red-400'
              }`}
            >
              {connectionQuality === 'good' ? (
                <Wifi className="h-3 w-3 mr-1" />
              ) : (
                <WifiOff className="h-3 w-3 mr-1" />
              )}
              {connectionQuality.charAt(0).toUpperCase() + connectionQuality.slice(1)}
            </Badge>
          </div>
        )}

        {/* Screen share indicator */}
        {isScreenSharing && (
          <div className="absolute bottom-3 left-3">
            <Badge className="bg-blue-600 text-white">
              <MonitorUp className="h-3 w-3 mr-1" /> Screen Sharing
            </Badge>
          </div>
        )}
      </Card>

      {/* ── Patient Thumbnails ───────────────────────────────────────────── */}
      {sessionStatus === 'live' && remoteStreamEntries.length > 0 && (
        <div className="grid grid-cols-5 gap-2">
          {remoteStreamEntries.slice(0, 10).map(([userId, stream]) => {
            const participant = participants.find((p) => p.userId === userId)
            const isExpanded = expandedPatient === userId

            return (
              <motion.div
                key={userId}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className={isExpanded ? 'col-span-5' : ''}
              >
                <Card
                  className={`relative bg-slate-900 border-slate-700 overflow-hidden cursor-pointer hover:border-blue-500 transition-colors ${
                    isExpanded ? 'aspect-video' : 'aspect-video'
                  }`}
                  onClick={() => setExpandedPatient(isExpanded ? null : userId)}
                >
                  <PatientVideo stream={stream} userId={userId} />
                  <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between">
                    <span className="text-[10px] text-white bg-black/60 px-1.5 py-0.5 rounded truncate">
                      {participant?.name || 'Patient'}
                    </span>
                    {isExpanded ? (
                      <Minimize2 className="h-3 w-3 text-white" />
                    ) : (
                      <Maximize2 className="h-3 w-3 text-white" />
                    )}
                  </div>
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Empty participant slots when live */}
      {sessionStatus === 'live' && remoteStreamEntries.length === 0 && (
        <div className="flex items-center justify-center py-6 text-slate-500 text-sm">
          <Users className="h-4 w-4 mr-2" />
          Waiting for participants to join...
        </div>
      )}

      {/* ── Video Controls ───────────────────────────────────────────────── */}
      <div className="flex items-center justify-center gap-2 py-2">
        <TooltipProvider>
          {/* Toggle Camera */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={isVideoOn ? 'default' : 'destructive'}
                size="icon"
                className="rounded-full h-11 w-11"
                onClick={toggleVideo}
                disabled={sessionStatus === 'ended'}
              >
                {isVideoOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{isVideoOn ? 'Turn off camera' : 'Turn on camera'}</TooltipContent>
          </Tooltip>

          {/* Toggle Microphone */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={isAudioOn ? 'default' : 'destructive'}
                size="icon"
                className="rounded-full h-11 w-11"
                onClick={toggleAudio}
                disabled={sessionStatus === 'ended'}
              >
                {isAudioOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{isAudioOn ? 'Mute microphone' : 'Unmute microphone'}</TooltipContent>
          </Tooltip>

          {/* Screen Share */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={isScreenSharing ? 'default' : 'outline'}
                size="icon"
                className={`rounded-full h-11 w-11 ${isScreenSharing ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
                onClick={handleToggleScreenShare}
                disabled={sessionStatus !== 'live'}
              >
                {isScreenSharing ? (
                  <MonitorUp className="h-5 w-5" />
                ) : (
                  <MonitorOff className="h-5 w-5" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {isScreenSharing ? 'Stop sharing' : 'Share screen'}
            </TooltipContent>
          </Tooltip>

          {/* Go Live / End Session */}
          {sessionStatus === 'waiting' && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className="rounded-full h-11 px-6 bg-red-600 hover:bg-red-700 text-white font-semibold"
                  onClick={handleGoLive}
                >
                  <Radio className="h-5 w-5 mr-2" />
                  Go Live
                </Button>
              </TooltipTrigger>
              <TooltipContent>Start broadcasting to all approved participants</TooltipContent>
            </Tooltip>
          )}

          {sessionStatus === 'live' && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="destructive"
                  className="rounded-full h-11 px-6 font-semibold"
                  onClick={handleEndSession}
                >
                  <CircleOff className="h-5 w-5 mr-2" />
                  End Session
                </Button>
              </TooltipTrigger>
              <TooltipContent>End the live session for all participants</TooltipContent>
            </Tooltip>
          )}
        </TooltipProvider>
      </div>
    </div>
  )
}

// ─── Patient Video Sub-component ────────────────────────────────────────────

function PatientVideo({ stream, userId }: { stream: MediaStream; userId: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      className="w-full h-full object-cover"
    />
  )
}
