import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ConsultationUser {
  id: string
  name: string
  email: string
  phone: string
  role: string
  age?: number
  gender?: string
  avatar?: string
}

export interface LiveSession {
  id: string
  title: string
  description?: string
  roomId: string
  hostId: string
  status: string
  maxParticipants: number
  chatEnabled: boolean
  scheduledAt?: string
  thumbnailUrl?: string
  isEmergency?: boolean
  invitedPatientIds?: string
  startedAt?: string
  endedAt?: string
  createdAt?: string
  participantCount?: number
  host?: { id: string; name: string; email: string; avatar?: string } | null
}

export interface Participant {
  id: string
  userId: string
  name: string
  role: string
  status: string
  socketId?: string
}

export interface PendingRequest {
  userId: string
  name: string
  socketId: string
  requestTime: number
}

export interface ChatMessage {
  id: string
  userId: string
  userName: string
  message: string
  type: string
  timestamp: Date | string
}

// ─── State Interface ─────────────────────────────────────────────────────────

interface ConsultationState {
  // Auth
  consultationUser: ConsultationUser | null
  consultationToken: string | null
  isAuthenticated: boolean

  // Session
  currentSession: LiveSession | null
  sessionStatus: 'idle' | 'waiting' | 'live' | 'ended'

  // Participants
  participants: Participant[]
  pendingQueue: PendingRequest[]

  // Chat
  chatMessages: ChatMessage[]
  chatEnabled: boolean

  // Video
  localStream: MediaStream | null
  remoteStreams: Map<string, MediaStream>
  isVideoOn: boolean
  isAudioOn: boolean

  // UI
  activeTab: 'video' | 'chat' | 'queue' | 'reports'
  isLoading: boolean
  error: string | null

  // Actions
  setUser: (user: ConsultationUser, token: string) => void
  logout: () => void
  setSession: (session: LiveSession | null) => void
  setSessionStatus: (status: ConsultationState['sessionStatus']) => void
  setParticipants: (participants: Participant[]) => void
  addParticipant: (participant: Participant) => void
  removeParticipant: (userId: string) => void
  setPendingQueue: (queue: PendingRequest[]) => void
  addPendingRequest: (request: PendingRequest) => void
  removePendingRequest: (userId: string) => void
  addChatMessage: (message: ChatMessage) => void
  setChatMessages: (messages: ChatMessage[]) => void
  setChatEnabled: (enabled: boolean) => void
  setLocalStream: (stream: MediaStream | null) => void
  addRemoteStream: (userId: string, stream: MediaStream) => void
  removeRemoteStream: (userId: string) => void
  toggleVideo: () => void
  toggleAudio: () => void
  setActiveTab: (tab: ConsultationState['activeTab']) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  reset: () => void
}

// ─── Initial State ───────────────────────────────────────────────────────────

const initialState = {
  // Auth
  consultationUser: null as ConsultationUser | null,
  consultationToken: null as string | null,
  isAuthenticated: false as boolean,

  // Session
  currentSession: null as LiveSession | null,
  sessionStatus: 'idle' as ConsultationState['sessionStatus'],

  // Participants
  participants: [] as Participant[],
  pendingQueue: [] as PendingRequest[],

  // Chat
  chatMessages: [] as ChatMessage[],
  chatEnabled: true as boolean,

  // Video
  localStream: null as MediaStream | null,
  remoteStreams: new Map<string, MediaStream>() as Map<string, MediaStream>,
  isVideoOn: true as boolean,
  isAudioOn: true as boolean,

  // UI
  activeTab: 'video' as ConsultationState['activeTab'],
  isLoading: false as boolean,
  error: null as string | null,
}

// ─── Store ───────────────────────────────────────────────────────────────────

export const useConsultationStore = create<ConsultationState>()(
  persist(
    (set) => ({
      ...initialState,

      // ── Auth Actions ──────────────────────────────────────────────────────

      setUser: (user, token) =>
        set({
          consultationUser: user,
          consultationToken: token,
          isAuthenticated: true,
        }),

      logout: () =>
        set({
          consultationUser: null,
          consultationToken: null,
          isAuthenticated: false,
          currentSession: null,
          sessionStatus: 'idle',
          participants: [],
          pendingQueue: [],
          chatMessages: [],
          localStream: null,
          remoteStreams: new Map(),
          isVideoOn: true,
          isAudioOn: true,
          activeTab: 'video',
          error: null,
        }),

      // ── Session Actions ───────────────────────────────────────────────────

      setSession: (session) =>
        set({ currentSession: session }),

      setSessionStatus: (status) =>
        set({ sessionStatus: status }),

      // ── Participant Actions ───────────────────────────────────────────────

      setParticipants: (participants) =>
        set({ participants }),

      addParticipant: (participant) =>
        set((state) => ({
          participants: [...state.participants, participant],
        })),

      removeParticipant: (userId) =>
        set((state) => ({
          participants: state.participants.filter((p) => p.userId !== userId),
        })),

      // ── Pending Queue Actions ─────────────────────────────────────────────

      setPendingQueue: (queue) =>
        set({ pendingQueue: queue }),

      addPendingRequest: (request) =>
        set((state) => ({
          pendingQueue: [...state.pendingQueue, request],
        })),

      removePendingRequest: (userId) =>
        set((state) => ({
          pendingQueue: state.pendingQueue.filter((p) => p.userId !== userId),
        })),

      // ── Chat Actions ──────────────────────────────────────────────────────

      addChatMessage: (message) =>
        set((state) => ({
          chatMessages: [...state.chatMessages, message],
        })),

      setChatMessages: (messages) =>
        set({ chatMessages: messages }),

      setChatEnabled: (enabled) =>
        set({ chatEnabled: enabled }),

      // ── Video / Stream Actions ────────────────────────────────────────────

      setLocalStream: (stream) =>
        set({ localStream: stream }),

      addRemoteStream: (userId, stream) =>
        set((state) => {
          const updated = new Map(state.remoteStreams)
          updated.set(userId, stream)
          return { remoteStreams: updated }
        }),

      removeRemoteStream: (userId) =>
        set((state) => {
          const updated = new Map(state.remoteStreams)
          updated.delete(userId)
          return { remoteStreams: updated }
        }),

      toggleVideo: () =>
        set((state) => {
          if (state.localStream) {
            state.localStream.getVideoTracks().forEach((track) => {
              track.enabled = !track.enabled
            })
          }
          return { isVideoOn: !state.isVideoOn }
        }),

      toggleAudio: () =>
        set((state) => {
          if (state.localStream) {
            state.localStream.getAudioTracks().forEach((track) => {
              track.enabled = !track.enabled
            })
          }
          return { isAudioOn: !state.isAudioOn }
        }),

      // ── UI Actions ────────────────────────────────────────────────────────

      setActiveTab: (tab) =>
        set({ activeTab: tab }),

      setLoading: (loading) =>
        set({ isLoading: loading }),

      setError: (error) =>
        set({ error }),

      // ── Reset ─────────────────────────────────────────────────────────────

      reset: () =>
        set({
          ...initialState,
          // Preserve auth state on reset (use logout to clear auth)
          consultationUser: null,
          consultationToken: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'consultation-auth',
      // Only persist auth-related state to localStorage
      partialize: (state) => ({
        consultationUser: state.consultationUser,
        consultationToken: state.consultationToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
