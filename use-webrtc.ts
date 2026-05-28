'use client'

import { useRef, useCallback, useEffect } from 'react'
import { useConsultationStore } from '@/lib/consultation-store'

// ─── ICE Servers ─────────────────────────────────────────────────────────────

const iceServers: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
}

// ─── Max peers for mesh topology ────────────────────────────────────────────

const MAX_PEERS = 10

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useWebRTC() {
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map())
  const reconnectTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const {
    localStream,
    consultationUser,
    setLocalStream,
    addRemoteStream,
    removeRemoteStream,
    isVideoOn,
    isAudioOn,
    toggleVideo,
    toggleAudio,
    setError,
  } = useConsultationStore()

  // ── Auto-reconnect ────────────────────────────────────────────────────────

  const scheduleReconnect = useCallback(
    (remoteUserId: string) => {
      // Clear any existing timer for this peer
      const existingTimer = reconnectTimersRef.current.get(remoteUserId)
      if (existingTimer) {
        clearTimeout(existingTimer)
      }

      const timer = setTimeout(() => {
        reconnectTimersRef.current.delete(remoteUserId)
        // Only attempt if we still have a connection object and it's in a bad state
        const pc = peerConnectionsRef.current.get(remoteUserId)
        if (pc && (pc.connectionState === 'disconnected' || pc.iceConnectionState === 'disconnected')) {
          // Restart ICE
          pc.restartIce()
        }
      }, 3000)

      reconnectTimersRef.current.set(remoteUserId, timer)
    },
    []
  )

  // ── Close a specific connection ───────────────────────────────────────────

  const closeConnection = useCallback(
    (userId: string) => {
      const pc = peerConnectionsRef.current.get(userId)
      if (pc) {
        pc.close()
        peerConnectionsRef.current.delete(userId)
      }
      removeRemoteStream(userId)

      // Clear any reconnect timer
      const timer = reconnectTimersRef.current.get(userId)
      if (timer) {
        clearTimeout(timer)
        reconnectTimersRef.current.delete(userId)
      }
    },
    [removeRemoteStream]
  )

  // ── Create a new RTCPeerConnection ───────────────────────────────────────

  const createPeerConnection = useCallback(
    (remoteUserId: string): RTCPeerConnection => {
      // Close existing connection if any
      const existing = peerConnectionsRef.current.get(remoteUserId)
      if (existing) {
        existing.close()
        peerConnectionsRef.current.delete(remoteUserId)
      }

      // Enforce max peer limit
      if (peerConnectionsRef.current.size >= MAX_PEERS) {
        setError(`Maximum number of participants (${MAX_PEERS}) reached`)
        throw new Error('Max peers reached')
      }

      const pc = new RTCPeerConnection(iceServers)

      peerConnectionsRef.current.set(remoteUserId, pc)

      // ── Add local tracks ───────────────────────────────────────────────

      if (localStream) {
        localStream.getTracks().forEach((track) => {
          pc.addTrack(track, localStream)
        })
      }

      // ── ICE candidate ──────────────────────────────────────────────────

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          window.dispatchEvent(
            new CustomEvent('webrtc-local-ice-candidate', {
              detail: {
                targetUserId: remoteUserId,
                candidate: event.candidate.toJSON(),
              },
            })
          )
        }
      }

      // ── Remote stream ──────────────────────────────────────────────────

      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          addRemoteStream(remoteUserId, event.streams[0])
        }
      }

      // ── Connection state ───────────────────────────────────────────────

      pc.onconnectionstatechange = () => {
        switch (pc.connectionState) {
          case 'disconnected':
            // Attempt auto-reconnect after a short delay
            scheduleReconnect(remoteUserId)
            break
          case 'failed':
            setError(`Connection with participant failed`)
            closeConnection(remoteUserId)
            break
          case 'closed':
            removeRemoteStream(remoteUserId)
            peerConnectionsRef.current.delete(remoteUserId)
            break
        }
      }

      pc.oniceconnectionstatechange = () => {
        switch (pc.iceConnectionState) {
          case 'failed':
            setError(`ICE connection with participant failed`)
            closeConnection(remoteUserId)
            break
          case 'disconnected':
            scheduleReconnect(remoteUserId)
            break
        }
      }

      return pc
    },
    [localStream, addRemoteStream, removeRemoteStream, setError, scheduleReconnect, closeConnection]
  )

  // ── Start Camera ──────────────────────────────────────────────────────────

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      // Apply current toggle states
      stream.getVideoTracks().forEach((track) => {
        track.enabled = isVideoOn
      })
      stream.getAudioTracks().forEach((track) => {
        track.enabled = isAudioOn
      })

      setLocalStream(stream)

      // If we already have peer connections, renegotiate to add the new tracks
      peerConnectionsRef.current.forEach((pc) => {
        stream.getTracks().forEach((track) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === track.kind)
          if (sender) {
            sender.replaceTrack(track)
          } else {
            pc.addTrack(track, stream)
          }
        })
      })

      return stream
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to access camera and microphone'
      setError(message)
      throw err
    }
  }, [isVideoOn, isAudioOn, setLocalStream, setError])

  // ── Stop Camera ───────────────────────────────────────────────────────────

  const stopCamera = useCallback(() => {
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        track.stop()
      })
      setLocalStream(null)
    }
  }, [localStream, setLocalStream])

  // ── Create Offer (broadcaster) ────────────────────────────────────────────

  const createOffer = useCallback(
    async (remoteUserId: string): Promise<RTCSessionDescriptionInit> => {
      try {
        const pc = createPeerConnection(remoteUserId)

        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        })

        await pc.setLocalDescription(offer)

        return offer
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to create offer'
        setError(message)
        throw err
      }
    },
    [createPeerConnection, setError]
  )

  // ── Handle Offer (viewer) ─────────────────────────────────────────────────

  const handleOffer = useCallback(
    async (offer: RTCSessionDescriptionInit, remoteUserId: string): Promise<RTCSessionDescriptionInit> => {
      try {
        const pc = createPeerConnection(remoteUserId)

        await pc.setRemoteDescription(new RTCSessionDescription(offer))

        const answer = await pc.createAnswer()

        await pc.setLocalDescription(answer)

        return answer
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to handle offer'
        setError(message)
        throw err
      }
    },
    [createPeerConnection, setError]
  )

  // ── Handle Answer ─────────────────────────────────────────────────────────

  const handleAnswer = useCallback(
    async (answer: RTCSessionDescriptionInit, remoteUserId: string) => {
      try {
        const pc = peerConnectionsRef.current.get(remoteUserId)
        if (!pc) {
          setError(`No peer connection found for ${remoteUserId}`)
          return
        }

        await pc.setRemoteDescription(new RTCSessionDescription(answer))
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to handle answer'
        setError(message)
        throw err
      }
    },
    [setError]
  )

  // ── Handle ICE Candidate ──────────────────────────────────────────────────

  const handleIceCandidate = useCallback(
    async (candidate: RTCIceCandidateInit, remoteUserId: string) => {
      try {
        const pc = peerConnectionsRef.current.get(remoteUserId)
        if (!pc) {
          // Connection might not exist yet; store candidate for later
          return
        }

        await pc.addIceCandidate(new RTCIceCandidate(candidate))
      } catch (err) {
        // ICE candidate errors are often non-fatal
        console.warn('Failed to add ICE candidate:', err)
      }
    },
    []
  )

  // ── Close all connections ─────────────────────────────────────────────────

  const closeAllConnections = useCallback(() => {
    peerConnectionsRef.current.forEach((pc) => {
      pc.close()
    })
    peerConnectionsRef.current.clear()

    reconnectTimersRef.current.forEach((timer) => {
      clearTimeout(timer)
    })
    reconnectTimersRef.current.clear()

    // Stop local stream
    stopCamera()
  }, [stopCamera])

  // ── Video/Audio Toggle (store-level, also updates tracks) ─────────────────

  const toggleVideoTrack = useCallback(() => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = !track.enabled
      })
    }
    toggleVideo()
  }, [localStream, toggleVideo])

  const toggleAudioTrack = useCallback(() => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = !track.enabled
      })
    }
    toggleAudio()
  }, [localStream, toggleAudio])

  // ── Listen for signaling events from useSignaling ─────────────────────────

  useEffect(() => {
    const onOffer = async (event: Event) => {
      const { fromUserId, offer } = (event as CustomEvent).detail
      try {
        const answer = await handleOffer(offer, fromUserId)
        // Dispatch answer back for signaling to send
        window.dispatchEvent(
          new CustomEvent('webrtc-send-answer', {
            detail: { targetUserId: fromUserId, answer },
          })
        )
      } catch {
        // Error already handled in handleOffer
      }
    }

    const onAnswer = async (event: Event) => {
      const { fromUserId, answer } = (event as CustomEvent).detail
      try {
        await handleAnswer(answer, fromUserId)
      } catch {
        // Error already handled in handleAnswer
      }
    }

    const onIceCandidate = async (event: Event) => {
      const { fromUserId, candidate } = (event as CustomEvent).detail
      try {
        await handleIceCandidate(candidate, fromUserId)
      } catch {
        // Non-fatal
      }
    }

    // When a new participant joins, the host creates an offer
    const onParticipantJoined = async (event: Event) => {
      const { participant } = (event as CustomEvent).detail
      if (consultationUser && participant.userId !== consultationUser.id) {
        try {
          const offer = await createOffer(participant.userId)
          // Dispatch offer for signaling to send
          window.dispatchEvent(
            new CustomEvent('webrtc-send-offer', {
              detail: { targetUserId: participant.userId, offer },
            })
          )
        } catch {
          // Error already handled in createOffer
        }
      }
    }

    window.addEventListener('webrtc-offer', onOffer)
    window.addEventListener('webrtc-answer', onAnswer)
    window.addEventListener('webrtc-ice-candidate', onIceCandidate)
    window.addEventListener('webrtc-participant-joined', onParticipantJoined)

    return () => {
      window.removeEventListener('webrtc-offer', onOffer)
      window.removeEventListener('webrtc-answer', onAnswer)
      window.removeEventListener('webrtc-ice-candidate', onIceCandidate)
      window.removeEventListener('webrtc-participant-joined', onParticipantJoined)
    }
  }, [consultationUser, createOffer, handleOffer, handleAnswer, handleIceCandidate])

  // ── Cleanup on unmount ────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      closeAllConnections()
    }
  }, [closeAllConnections])

  return {
    startCamera,
    stopCamera,
    createOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    toggleVideo: toggleVideoTrack,
    toggleAudio: toggleAudioTrack,
    closeConnection,
    closeAllConnections,
    peerConnections: peerConnectionsRef,
  }
}
