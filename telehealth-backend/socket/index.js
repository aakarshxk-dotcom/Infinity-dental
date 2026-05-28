const jwt = require('jsonwebtoken')

const rooms = new Map()
const socketToRoom = new Map()
const socketToUserId = new Map()

function generateRoomId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let id = ''
  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}

function setupSocket(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        socket.userId = decoded.id
        socket.userRole = decoded.role
      } catch {
        // Allow connection without valid token (guest)
      }
    }
    next()
  })

  io.on('connection', (socket) => {
    console.log(`[CONNECT] socket=${socket.id}`)

    socket.on('create-session', (payload) => {
      const {
        userId = socket.userId || `host-${Date.now()}`,
        name = 'Admin',
        title = 'Live Session',
        description = '',
        maxParticipants = 4,
        scheduledAt = null,
        isEmergency = false,
        invitedPatientIds = [],
      } = payload || {}

      let roomId
      do {
        roomId = generateRoomId()
      } while (rooms.has(roomId))

      const room = {
        roomId,
        hostId: userId,
        hostName: name,
        title,
        description,
        status: 'waiting',
        participants: new Map(),
        pendingQueue: new Map(),
        chatEnabled: true,
        maxParticipants,
        scheduledAt,
        isEmergency,
        invitedPatientIds,
        tokens: new Map(),
        createdAt: Date.now(),
      }

      room.participants.set(userId, {
        socketId: socket.id,
        name,
        role: 'admin',
        status: 'approved',
      })

      rooms.set(roomId, room)
      socketToRoom.set(socket.id, roomId)
      socketToUserId.set(socket.id, userId)
      socket.join(roomId)

      console.log(`[CREATE-SESSION] admin=${userId} room=${roomId}`)

      socket.emit('session-created', {
        session: serializeRoom(room),
      })
    })

    socket.on('join-session', (payload) => {
      const { roomId, userId, name } = payload || {}
      if (!roomId || !userId || !name) {
        socket.emit('join-error', { message: 'Missing required fields' })
        return
      }

      const room = rooms.get(roomId)
      if (!room) {
        socket.emit('join-error', { message: 'Session not found' })
        return
      }
      if (room.status === 'ended') {
        socket.emit('join-error', { message: 'Session has ended' })
        return
      }
      if (room.participants.size >= room.maxParticipants) {
        socket.emit('join-error', { message: 'Session is full' })
        return
      }

      if (room.participants.has(userId)) {
        room.participants.set(userId, {
          socketId: socket.id, name, role: 'viewer', status: 'approved',
        })
        socketToRoom.set(socket.id, roomId)
        socketToUserId.set(socket.id, userId)
        socket.join(roomId)
        socket.emit('session-joined', {
          roomId, status: room.status,
          participants: serializeParticipants(room.participants),
          chatEnabled: room.chatEnabled,
        })
        socket.to(roomId).emit('participant-joined', { userId, name, role: 'viewer', status: 'approved' })
        return
      }

      room.pendingQueue.set(userId, {
        socketId: socket.id, name, requestTime: Date.now(),
      })
      socketToRoom.set(socket.id, roomId)
      socketToUserId.set(socket.id, userId)
      socket.join(roomId)

      const admin = room.participants.get(room.hostId)
      if (admin) {
        io.to(admin.socketId).emit('join-request', { userId, name, requestTime: Date.now() })
      }
      socket.emit('join-pending', { roomId, message: 'Waiting for admin approval' })
    })

    socket.on('approve-join', (payload) => {
      const { roomId, userId, adminId } = payload || {}
      const room = rooms.get(roomId)
      if (!room || room.hostId !== adminId) {
        socket.emit('error', { message: 'Not authorized or session not found' })
        return
      }
      const pending = room.pendingQueue.get(userId)
      if (!pending) {
        socket.emit('error', { message: 'No pending request' })
        return
      }
      if (room.participants.size >= room.maxParticipants) {
        socket.emit('error', { message: 'Session is full' })
        return
      }

      room.pendingQueue.delete(userId)
      room.participants.set(userId, {
        socketId: pending.socketId, name: pending.name, role: 'viewer', status: 'approved',
      })

      io.to(pending.socketId).emit('join-approved', {
        roomId, participants: serializeParticipants(room.participants), chatEnabled: room.chatEnabled,
      })
      io.to(roomId).emit('participant-joined', {
        userId, name: pending.name, role: 'viewer', status: 'approved',
      })
    })

    socket.on('reject-join', (payload) => {
      const { roomId, userId, adminId } = payload || {}
      const room = rooms.get(roomId)
      if (!room || room.hostId !== adminId) return

      const pending = room.pendingQueue.get(userId)
      if (!pending) return

      room.pendingQueue.delete(userId)
      io.to(pending.socketId).emit('join-rejected', { roomId, message: 'Join request rejected' })
      io.sockets.sockets.get(pending.socketId)?.leave(roomId)
      socketToRoom.delete(pending.socketId)
      socketToUserId.delete(pending.socketId)
    })

    socket.on('offer', (payload) => {
      const { roomId, targetUserId, sdp, fromUserId } = payload || {}
      const room = rooms.get(roomId)
      if (!room) return
      const target = room.participants.get(targetUserId)
      if (!target) return
      io.to(target.socketId).emit('offer', { fromUserId, sdp })
    })

    socket.on('answer', (payload) => {
      const { roomId, targetUserId, sdp, fromUserId } = payload || {}
      const room = rooms.get(roomId)
      if (!room) return
      const target = room.participants.get(targetUserId)
      if (!target) return
      io.to(target.socketId).emit('answer', { fromUserId, sdp })
    })

    socket.on('ice-candidate', (payload) => {
      const { roomId, targetUserId, candidate, fromUserId } = payload || {}
      const room = rooms.get(roomId)
      if (!room) return
      const target = room.participants.get(targetUserId)
      if (!target) return
      io.to(target.socketId).emit('ice-candidate', { fromUserId, candidate })
    })

    socket.on('chat-message', (payload) => {
      const { roomId, userId, name, message } = payload || {}
      const room = rooms.get(roomId)
      if (!room || !room.chatEnabled) return

      const participant = room.participants.get(userId)
      if (!participant || participant.status === 'muted') return

      const msg = { userId, name, message, timestamp: Date.now() }
      io.to(roomId).emit('chat-message', msg)
    })

    socket.on('go-live', (payload) => {
      const { roomId, userId } = payload || {}
      const room = rooms.get(roomId)
      if (!room || room.hostId !== userId) return

      room.status = 'live'
      io.to(roomId).emit('session-live', { roomId, participants: serializeParticipants(room.participants) })
    })

    socket.on('end-session', (payload) => {
      const { roomId, userId } = payload || {}
      const room = rooms.get(roomId)
      if (!room || room.hostId !== userId) return

      room.status = 'ended'
      io.to(roomId).emit('session-ended', { roomId, endedBy: userId })
      io.in(roomId).socketsLeave(roomId)
      for (const [, p] of room.participants) { socketToRoom.delete(p.socketId); socketToUserId.delete(p.socketId) }
      for (const [, p] of room.pendingQueue) { socketToRoom.delete(p.socketId); socketToUserId.delete(p.socketId) }
      rooms.delete(roomId)
    })

    socket.on('leave-session', () => handleLeave(socket))

    socket.on('disconnect', () => handleDisconnect(socket))

    socket.on('get-session-info', (payload) => {
      const { roomId } = payload || {}
      const room = rooms.get(roomId)
      if (!room) {
        socket.emit('error', { message: 'Session not found' })
        return
      }
      socket.emit('session-info', serializeRoomInfo(room))
    })
  })
}

function serializeParticipants(participants) {
  return Array.from(participants.entries()).map(([userId, p]) => ({
    userId, name: p.name, role: p.role, status: p.status,
  }))
}

function serializeRoom(room) {
  return {
    id: room.roomId,
    title: room.title,
    description: room.description,
    roomId: room.roomId,
    hostId: room.hostId,
    hostName: room.hostName,
    status: room.status,
    maxParticipants: room.maxParticipants,
    chatEnabled: room.chatEnabled,
    scheduledAt: room.scheduledAt,
    isEmergency: room.isEmergency,
    participants: serializeParticipants(room.participants),
    createdAt: new Date(room.createdAt).toISOString(),
  }
}

function serializeRoomInfo(room) {
  return {
    roomId: room.roomId,
    title: room.title,
    description: room.description,
    hostName: room.hostName,
    status: room.status,
    chatEnabled: room.chatEnabled,
    participants: serializeParticipants(room.participants),
    pendingCount: room.pendingQueue.size,
    maxParticipants: room.maxParticipants,
    scheduledAt: room.scheduledAt,
    isEmergency: room.isEmergency,
  }
}

function handleLeave(socket) {
  const roomId = socketToRoom.get(socket.id)
  if (!roomId) return
  const room = rooms.get(roomId)
  if (!room) return

  let leavingUserId = null
  for (const [userId, p] of room.participants) {
    if (p.socketId === socket.id) { leavingUserId = userId; break }
  }
  let pendingUserId = null
  for (const [userId, p] of room.pendingQueue) {
    if (p.socketId === socket.id) { pendingUserId = userId; break }
  }

  if (pendingUserId) {
    room.pendingQueue.delete(pendingUserId)
    const admin = room.participants.get(room.hostId)
    if (admin) {
      io.to(admin.socketId).emit('queue-updated', { pending: serializeParticipants(room.pendingQueue) })
    }
  }

  if (leavingUserId) {
    if (room.hostId === leavingUserId) {
      room.status = 'ended'
      io.to(roomId).emit('session-ended', { roomId, endedBy: leavingUserId })
      io.in(roomId).socketsLeave(roomId)
      for (const [, p] of room.participants) { socketToRoom.delete(p.socketId); socketToUserId.delete(p.socketId) }
      for (const [, p] of room.pendingQueue) { socketToRoom.delete(p.socketId); socketToUserId.delete(p.socketId) }
      rooms.delete(roomId)
      return
    }
    room.participants.delete(leavingUserId)
    socket.leave(roomId)
    socketToRoom.delete(socket.id)
    socketToUserId.delete(socket.id)
    io.to(roomId).emit('participant-left', { userId: leavingUserId, roomId })
  }
}

function handleDisconnect(socket) {
  const roomId = socketToRoom.get(socket.id)
  if (!roomId) return
  const room = rooms.get(roomId)
  if (!room) {
    socketToRoom.delete(socket.id)
    socketToUserId.delete(socket.id)
    return
  }

  let disconnectedUserId = null
  for (const [userId, p] of room.participants) {
    if (p.socketId === socket.id) { disconnectedUserId = userId; break }
  }

  if (disconnectedUserId) {
    if (room.hostId === disconnectedUserId) {
      room.status = 'ended'
      io.to(roomId).emit('session-ended', { roomId, endedBy: disconnectedUserId })
      io.in(roomId).socketsLeave(roomId)
      for (const [, p] of room.participants) { socketToRoom.delete(p.socketId); socketToUserId.delete(p.socketId) }
      for (const [, p] of room.pendingQueue) { socketToRoom.delete(p.socketId); socketToUserId.delete(p.socketId) }
      rooms.delete(roomId)
      return
    }
    room.participants.delete(disconnectedUserId)
    socketToRoom.delete(socket.id)
    socketToUserId.delete(socket.id)
    io.to(roomId).emit('participant-left', { userId: disconnectedUserId, roomId })
  }
}

module.exports = { setupSocket }
