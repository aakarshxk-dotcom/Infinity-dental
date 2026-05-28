import { Server } from "socket.io";

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────

interface Participant {
  socketId: string;
  name: string;
  role: "admin" | "viewer";
  status: "approved" | "muted" | "removed";
}

interface PendingRequest {
  socketId: string;
  name: string;
  requestTime: number;
}

interface Room {
  roomId: string;
  hostId: string;
  hostName: string;
  title: string;
  description: string;
  status: "waiting" | "live" | "ended";
  participants: Map<string, Participant>;
  pendingQueue: Map<string, PendingRequest>;
  chatEnabled: boolean;
  maxParticipants: number;
  scheduledAt: string | null;
  invitedPatientIds: string[];
  isEmergency: boolean;
  thumbnailUrl: string | null;
  tokens: Map<string, { userId: string; name: string }>; // session tokens for scheduled sessions
  createdAt: number;
}

interface ScheduledSessionInfo {
  roomId: string;
  adminId: string;
  scheduledAt: string;
  patientIds: string[];
  title: string;
  description: string;
}

// ──────────────────────────────────────────────
// In-Memory State
// ──────────────────────────────────────────────

const rooms = new Map<string, Room>();
const socketToRoom = new Map<string, string>();
const socketToUserId = new Map<string, string>();

// Store scheduled sessions (roomId -> info)
const scheduledSessions = new Map<string, ScheduledSessionInfo>();

function generateRoomId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "";
  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

function generateToken(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 24; i++) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return token;
}

function getRoom(roomId: string): Room | undefined {
  return rooms.get(roomId);
}

function serializeParticipants(participants: Map<string, Participant>) {
  return Array.from(participants.entries()).map(([userId, p]) => ({
    userId,
    name: p.name,
    role: p.role,
    status: p.status,
  }));
}

function serializePendingQueue(pendingQueue: Map<string, PendingRequest>) {
  return Array.from(pendingQueue.entries()).map(([userId, p]) => ({
    userId,
    name: p.name,
    requestTime: p.requestTime,
  }));
}

function roomToSessionFormat(room: Room) {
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
    thumbnailUrl: room.thumbnailUrl,
    isEmergency: room.isEmergency,
    invitedPatientIds: room.invitedPatientIds,
    participants: serializeParticipants(room.participants),
    createdAt: new Date(room.createdAt).toISOString(),
  };
}

// ──────────────────────────────────────────────
// Socket.io Server
// ──────────────────────────────────────────────

const PORT = 3002;

const io = new Server({
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
  path: "/",
});

io.listen(PORT);
console.log(`🦷 Signaling server running on port ${PORT}`);

// ──────────────────────────────────────────────
// Connection Handler
// ──────────────────────────────────────────────

io.on("connection", (socket) => {
  console.log(`[CONNECT] socket=${socket.id}`);

  // ─── Room / Session Management ───────────────

  // Support both old format {userId, name} and new format {title, description, maxParticipants}
  socket.on(
    "create-session",
    (payload: {
      userId?: string;
      name?: string;
      title?: string;
      description?: string;
      maxParticipants?: number;
      scheduledAt?: string;
      thumbnailUrl?: string;
      isEmergency?: boolean;
      invitedPatientIds?: string[];
    }) => {
      // Support both old and new formats
      const userId = payload.userId || `host-${Date.now()}`;
      const name = payload.name || "Admin";
      const title = payload.title || `Live Session`;
      const description = payload.description || "";
      const maxParticipants = payload.maxParticipants || 10;

      // Generate a unique room ID (ensure no collision)
      let roomId: string;
      do {
        roomId = generateRoomId();
      } while (rooms.has(roomId));

      const room: Room = {
        roomId,
        hostId: userId,
        hostName: name,
        title,
        description,
        status: "waiting",
        participants: new Map(),
        pendingQueue: new Map(),
        chatEnabled: true,
        maxParticipants,
        scheduledAt: payload.scheduledAt || null,
        thumbnailUrl: payload.thumbnailUrl || null,
        isEmergency: payload.isEmergency || false,
        invitedPatientIds: payload.invitedPatientIds || [],
        tokens: new Map(),
        createdAt: Date.now(),
      };

      room.participants.set(userId, {
        socketId: socket.id,
        name,
        role: "admin",
        status: "approved",
      });

      rooms.set(roomId, room);
      socketToRoom.set(socket.id, roomId);
      socketToUserId.set(socket.id, userId);
      socket.join(roomId);

      console.log(
        `[CREATE-SESSION] admin=${userId} name=${name} title=${title} room=${roomId} emergency=${room.isEmergency}`
      );

      // Return in the format the client expects: { session: LiveSession }
      socket.emit("session-created", {
        session: roomToSessionFormat(room),
      });
    }
  );

  socket.on(
    "join-session",
    (payload: { roomId: string; userId: string; name: string }) => {
      const { roomId, userId, name } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("join-error", { message: "Session not found" });
        return;
      }

      if (room.status === "ended") {
        socket.emit("join-error", { message: "Session has ended" });
        return;
      }

      // Check if already a participant
      if (room.participants.has(userId)) {
        // Update socket ID for reconnect
        room.participants.set(userId, {
          socketId: socket.id,
          name,
          role: "viewer",
          status: "approved",
        });
        socketToRoom.set(socket.id, roomId);
        socketToUserId.set(socket.id, userId);
        socket.join(roomId);

        socket.emit("session-joined", {
          roomId,
          status: room.status,
          participants: serializeParticipants(room.participants),
          chatEnabled: room.chatEnabled,
        });

        socket.to(roomId).emit("participant-joined", {
          userId,
          name,
          role: "viewer",
          status: "approved",
        });
        return;
      }

      // Check room capacity
      if (room.participants.size >= room.maxParticipants) {
        socket.emit("join-error", { message: "Session is full" });
        return;
      }

      // Add to pending queue instead of directly joining
      room.pendingQueue.set(userId, {
        socketId: socket.id,
        name,
        requestTime: Date.now(),
      });
      socketToRoom.set(socket.id, roomId);
      socketToUserId.set(socket.id, userId);
      socket.join(roomId);

      console.log(
        `[JOIN-REQUEST] userId=${userId} name=${name} room=${roomId}`
      );

      // Notify admin about the pending request
      const admin = room.participants.get(room.hostId);
      if (admin) {
        io.to(admin.socketId).emit("join-request", {
          userId,
          name,
          requestTime: Date.now(),
        });
      }

      socket.emit("join-pending", {
        roomId,
        message: "Waiting for admin approval",
      });
    }
  );

  // ─── Join with Token (for scheduled sessions) ──────

  socket.on(
    "join-session-with-token",
    (payload: { roomId: string; userId: string; name: string; token: string }) => {
      const { roomId, userId, name, token } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("join-error", { message: "Session not found" });
        return;
      }

      if (room.status === "ended") {
        socket.emit("join-error", { message: "Session has ended" });
        return;
      }

      // Verify the token is valid for this session
      const tokenData = room.tokens.get(token);
      if (!tokenData || tokenData.userId !== userId) {
        socket.emit("join-error", { message: "Invalid or expired session token" });
        return;
      }

      // Check room capacity
      if (room.participants.size >= room.maxParticipants) {
        socket.emit("join-error", { message: "Session is full" });
        return;
      }

      // Token is valid - remove it (one-time use)
      room.tokens.delete(token);

      // Remove from pending queue if present
      room.pendingQueue.delete(userId);

      // Auto-approve the join (no need for admin approval)
      room.participants.set(userId, {
        socketId: socket.id,
        name,
        role: "viewer",
        status: "approved",
      });

      socketToRoom.set(socket.id, roomId);
      socketToUserId.set(socket.id, userId);
      socket.join(roomId);

      console.log(
        `[JOIN-WITH-TOKEN] userId=${userId} name=${name} room=${roomId} (auto-approved)`
      );

      // Notify the joining user
      socket.emit("session-joined", {
        roomId,
        status: room.status,
        participants: serializeParticipants(room.participants),
        chatEnabled: room.chatEnabled,
      });

      // Notify all other participants in the room
      socket.to(roomId).emit("participant-joined", {
        userId,
        name,
        role: "viewer",
        status: "approved",
      });

      // Send updated queue to admin
      const admin = room.participants.get(room.hostId);
      if (admin) {
        io.to(admin.socketId).emit("queue-updated", {
          pending: serializePendingQueue(room.pendingQueue),
        });
      }
    }
  );

  socket.on("leave-session", () => {
    handleLeave(socket);
  });

  socket.on(
    "end-session",
    (payload: { roomId: string; userId: string }) => {
      const { roomId, userId } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("error", { message: "Session not found" });
        return;
      }

      if (room.hostId !== userId) {
        socket.emit("error", { message: "Only admin can end the session" });
        return;
      }

      room.status = "ended";

      console.log(`[END-SESSION] room=${roomId} admin=${userId}`);

      // Notify all participants
      io.to(roomId).emit("session-ended", { roomId, endedBy: userId });

      // Disconnect all sockets from the room
      io.in(roomId).socketsLeave(roomId);

      // Clean up socketToRoom mappings for all participants
      for (const [, participant] of room.participants) {
        socketToRoom.delete(participant.socketId);
        socketToUserId.delete(participant.socketId);
      }
      for (const [, pending] of room.pendingQueue) {
        socketToRoom.delete(pending.socketId);
        socketToUserId.delete(pending.socketId);
      }

      rooms.delete(roomId);
      scheduledSessions.delete(roomId);
    }
  );

  // ─── Notify Patients ────────────────────────

  socket.on(
    "notify-patients",
    (payload: { roomId: string; patientIds: string[]; message: string; adminId: string }) => {
      const { roomId, patientIds, message, adminId } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("error", { message: "Session not found" });
        return;
      }

      // Verify admin
      if (room.hostId !== adminId) {
        socket.emit("error", { message: "Only admin can notify patients" });
        return;
      }

      console.log(
        `[NOTIFY-PATIENTS] room=${roomId} admin=${adminId} patients=${patientIds.length}`
      );

      // Send notification to each patient's socket
      for (const patientId of patientIds) {
        // Check if patient is already a participant
        const participant = room.participants.get(patientId);
        if (participant) {
          io.to(participant.socketId).emit("patient-notification", {
            roomId,
            message,
            fromAdmin: adminId,
            timestamp: Date.now(),
          });
          continue;
        }

        // Check if patient is in pending queue
        const pending = room.pendingQueue.get(patientId);
        if (pending) {
          io.to(pending.socketId).emit("patient-notification", {
            roomId,
            message,
            fromAdmin: adminId,
            timestamp: Date.now(),
          });
        }
      }

      // Acknowledge to admin
      socket.emit("notify-patients-sent", {
        roomId,
        notifiedCount: patientIds.length,
      });
    }
  );

  // ─── Schedule Session ───────────────────────

  socket.on(
    "schedule-session",
    (payload: { roomId: string; adminId: string; scheduledAt: string; patientIds: string[]; title?: string; description?: string }) => {
      const { roomId, adminId, scheduledAt, patientIds, title, description } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("error", { message: "Session not found" });
        return;
      }

      // Verify admin
      if (room.hostId !== adminId) {
        socket.emit("error", { message: "Only admin can schedule sessions" });
        return;
      }

      // Store scheduled session info
      const sessionInfo: ScheduledSessionInfo = {
        roomId,
        adminId,
        scheduledAt,
        patientIds,
        title: title || room.title,
        description: description || room.description,
      };
      scheduledSessions.set(roomId, sessionInfo);

      // Update room scheduled time
      room.scheduledAt = scheduledAt;
      room.invitedPatientIds = patientIds;

      // Generate tokens for each invited patient
      for (const patientId of patientIds) {
        const token = generateToken();
        room.tokens.set(token, { userId: patientId, name: "" });
      }

      console.log(
        `[SCHEDULE-SESSION] room=${roomId} admin=${adminId} scheduledAt=${scheduledAt} patients=${patientIds.length}`
      );

      // Emit to all specified patient IDs that are currently connected
      for (const patientId of patientIds) {
        const participant = room.participants.get(patientId);
        if (participant) {
          io.to(participant.socketId).emit("session-scheduled", {
            roomId,
            scheduledAt,
            title: sessionInfo.title,
            description: sessionInfo.description,
            adminName: room.hostName,
          });
          continue;
        }

        const pending = room.pendingQueue.get(patientId);
        if (pending) {
          io.to(pending.socketId).emit("session-scheduled", {
            roomId,
            scheduledAt,
            title: sessionInfo.title,
            description: sessionInfo.description,
            adminName: room.hostName,
          });
        }
      }

      // Acknowledge to admin
      socket.emit("schedule-session-confirmed", {
        roomId,
        scheduledAt,
        patientIds,
        tokens: Array.from(room.tokens.entries()).map(([token, data]) => ({
          token,
          userId: data.userId,
        })),
      });
    }
  );

  // ─── Approval Queue ──────────────────────────

  socket.on(
    "request-join",
    (payload: { roomId: string; userId: string; name: string }) => {
      const { roomId, userId, name } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("join-error", { message: "Session not found" });
        return;
      }

      if (room.participants.has(userId)) {
        socket.emit("join-approved", {
          roomId,
          participants: serializeParticipants(room.participants),
          chatEnabled: room.chatEnabled,
        });
        return;
      }

      if (room.participants.size >= room.maxParticipants) {
        socket.emit("join-error", { message: "Session is full" });
        return;
      }

      room.pendingQueue.set(userId, {
        socketId: socket.id,
        name,
        requestTime: Date.now(),
      });

      socketToRoom.set(socket.id, roomId);
      socketToUserId.set(socket.id, userId);
      socket.join(roomId);

      console.log(
        `[REQUEST-JOIN] userId=${userId} name=${name} room=${roomId}`
      );

      // Notify admin
      const admin = room.participants.get(room.hostId);
      if (admin) {
        io.to(admin.socketId).emit("join-request", {
          userId,
          name,
          requestTime: Date.now(),
        });
      }

      socket.emit("join-pending", {
        roomId,
        message: "Waiting for admin approval",
      });
    }
  );

  socket.on(
    "approve-join",
    (payload: { roomId: string; userId: string; adminId: string }) => {
      const { roomId, userId, adminId } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("error", { message: "Session not found" });
        return;
      }

      if (room.hostId !== adminId) {
        socket.emit("error", { message: "Only admin can approve" });
        return;
      }

      const pending = room.pendingQueue.get(userId);
      if (!pending) {
        socket.emit("error", { message: "No pending request for this user" });
        return;
      }

      if (room.participants.size >= room.maxParticipants) {
        socket.emit("error", { message: "Session is full" });
        return;
      }

      // Move from pending to participants
      room.pendingQueue.delete(userId);
      room.participants.set(userId, {
        socketId: pending.socketId,
        name: pending.name,
        role: "viewer",
        status: "approved",
      });

      console.log(
        `[APPROVE-JOIN] userId=${userId} name=${pending.name} room=${roomId}`
      );

      // Notify the approved user
      io.to(pending.socketId).emit("join-approved", {
        roomId,
        participants: serializeParticipants(room.participants),
        chatEnabled: room.chatEnabled,
      });

      // Notify ALL participants in the room (including admin) about the new participant
      io.to(roomId).emit("participant-joined", {
        userId,
        name: pending.name,
        role: "viewer",
        status: "approved",
      });

      // Send updated queue to admin
      const admin = room.participants.get(room.hostId);
      if (admin) {
        io.to(admin.socketId).emit("queue-updated", {
          pending: serializePendingQueue(room.pendingQueue),
        });
      }
    }
  );

  socket.on(
    "reject-join",
    (payload: { roomId: string; userId: string; adminId: string }) => {
      const { roomId, userId, adminId } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("error", { message: "Session not found" });
        return;
      }

      if (room.hostId !== adminId) {
        socket.emit("error", { message: "Only admin can reject" });
        return;
      }

      const pending = room.pendingQueue.get(userId);
      if (!pending) {
        socket.emit("error", { message: "No pending request for this user" });
        return;
      }

      room.pendingQueue.delete(userId);

      console.log(
        `[REJECT-JOIN] userId=${userId} room=${roomId}`
      );

      // Notify the rejected user
      io.to(pending.socketId).emit("join-rejected", {
        roomId,
        message: "Your join request was not approved",
      });

      // Remove the rejected socket from the room
      io.sockets.sockets.get(pending.socketId)?.leave(roomId);
      socketToRoom.delete(pending.socketId);
      socketToUserId.delete(pending.socketId);

      // Send updated queue to admin
      const admin = room.participants.get(room.hostId);
      if (admin) {
        io.to(admin.socketId).emit("queue-updated", {
          pending: serializePendingQueue(room.pendingQueue),
        });
      }
    }
  );

  socket.on("get-queue", (payload: { roomId: string }) => {
    const { roomId } = payload;
    const room = getRoom(roomId);

    if (!room) {
      socket.emit("error", { message: "Session not found" });
      return;
    }

    socket.emit("queue-updated", {
      pending: serializePendingQueue(room.pendingQueue),
    });
  });

  // ─── WebRTC Signaling ────────────────────────

  socket.on(
    "offer",
    (payload: { roomId: string; targetUserId: string; sdp: RTCSessionDescriptionInit; fromUserId: string }) => {
      const { roomId, targetUserId, sdp, fromUserId } = payload;
      const room = getRoom(roomId);

      if (!room) return;

      const target = room.participants.get(targetUserId);
      if (!target) return;

      console.log(
        `[OFFER] from=${fromUserId} to=${targetUserId} room=${roomId}`
      );

      io.to(target.socketId).emit("offer", {
        fromUserId,
        sdp,
      });
    }
  );

  socket.on(
    "answer",
    (payload: { roomId: string; targetUserId: string; sdp: RTCSessionDescriptionInit; fromUserId: string }) => {
      const { roomId, targetUserId, sdp, fromUserId } = payload;
      const room = getRoom(roomId);

      if (!room) return;

      const target = room.participants.get(targetUserId);
      if (!target) return;

      console.log(
        `[ANSWER] from=${fromUserId} to=${targetUserId} room=${roomId}`
      );

      io.to(target.socketId).emit("answer", {
        fromUserId,
        sdp,
      });
    }
  );

  socket.on(
    "ice-candidate",
    (payload: { roomId: string; targetUserId: string; candidate: RTCIceCandidateInit; fromUserId: string }) => {
      const { roomId, targetUserId, candidate, fromUserId } = payload;
      const room = getRoom(roomId);

      if (!room) return;

      const target = room.participants.get(targetUserId);
      if (!target) return;

      io.to(target.socketId).emit("ice-candidate", {
        fromUserId,
        candidate,
      });
    }
  );

  // ─── Live Chat ───────────────────────────────

  socket.on(
    "chat-message",
    (payload: { roomId: string; userId: string; name: string; message: string }) => {
      const { roomId, userId, name, message } = payload;
      const room = getRoom(roomId);

      if (!room) return;

      if (!room.chatEnabled) {
        socket.emit("chat-disabled", { message: "Chat is currently disabled" });
        return;
      }

      const participant = room.participants.get(userId);
      if (!participant) return;

      if (participant.status === "muted") {
        socket.emit("chat-muted", { message: "You are muted" });
        return;
      }

      const chatMsg = {
        userId,
        name,
        message,
        timestamp: Date.now(),
      };

      console.log(
        `[CHAT] room=${roomId} user=${name}(${userId}): ${message}`
      );

      // Broadcast to all users in the room (including sender for confirmation)
      io.to(roomId).emit("chat-message", chatMsg);
    }
  );

  // ─── Session Controls ────────────────────────

  socket.on(
    "mute-participant",
    (payload: { roomId: string; userId: string; adminId: string }) => {
      const { roomId, userId, adminId } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("error", { message: "Session not found" });
        return;
      }

      if (room.hostId !== adminId) {
        socket.emit("error", { message: "Only admin can mute participants" });
        return;
      }

      const participant = room.participants.get(userId);
      if (!participant) {
        socket.emit("error", { message: "Participant not found" });
        return;
      }

      participant.status = "muted";

      console.log(
        `[MUTE] room=${roomId} admin=${adminId} target=${userId}`
      );

      // Notify the muted participant
      io.to(participant.socketId).emit("muted", {
        roomId,
        message: "You have been muted by the admin",
      });

      // Notify room
      socket.to(roomId).emit("participant-muted", {
        userId,
        roomId,
      });
    }
  );

  socket.on(
    "remove-participant",
    (payload: { roomId: string; userId: string; adminId: string }) => {
      const { roomId, userId, adminId } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("error", { message: "Session not found" });
        return;
      }

      if (room.hostId !== adminId) {
        socket.emit("error", { message: "Only admin can remove participants" });
        return;
      }

      const participant = room.participants.get(userId);
      if (!participant) {
        socket.emit("error", { message: "Participant not found" });
        return;
      }

      participant.status = "removed";
      room.participants.delete(userId);

      console.log(
        `[REMOVE] room=${roomId} admin=${adminId} target=${userId}`
      );

      // Notify the removed participant
      io.to(participant.socketId).emit("removed", {
        roomId,
        message: "You have been removed from the session",
      });

      // Remove socket from room
      io.sockets.sockets.get(participant.socketId)?.leave(roomId);
      socketToRoom.delete(participant.socketId);
      socketToUserId.delete(participant.socketId);

      // Notify room
      socket.to(roomId).emit("participant-removed", {
        userId,
        roomId,
      });
    }
  );

  socket.on(
    "toggle-chat",
    (payload: { roomId: string; enabled: boolean; adminId: string }) => {
      const { roomId, enabled, adminId } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("error", { message: "Session not found" });
        return;
      }

      if (room.hostId !== adminId) {
        socket.emit("error", { message: "Only admin can toggle chat" });
        return;
      }

      room.chatEnabled = enabled;

      console.log(
        `[TOGGLE-CHAT] room=${roomId} enabled=${enabled}`
      );

      // Notify all participants
      io.to(roomId).emit("chat-toggled", {
        roomId,
        chatEnabled: enabled,
      });
    }
  );

  // ─── Go Live ─────────────────────────────────

  socket.on(
    "go-live",
    (payload: { roomId: string; userId: string }) => {
      const { roomId, userId } = payload;
      const room = getRoom(roomId);

      if (!room) {
        socket.emit("error", { message: "Session not found" });
        return;
      }

      if (room.hostId !== userId) {
        socket.emit("error", { message: "Only admin can go live" });
        return;
      }

      room.status = "live";

      console.log(`[GO-LIVE] room=${roomId}`);

      // Notify all approved participants
      io.to(roomId).emit("session-live", {
        roomId,
        participants: serializeParticipants(room.participants),
      });
    }
  );

  // ─── Disconnect ──────────────────────────────

  socket.on("disconnect", (reason) => {
    console.log(`[DISCONNECT] socket=${socket.id} reason=${reason}`);
    handleDisconnect(socket);
  });

  // ─── Helper: Get session info ────────────────

  socket.on("get-session-info", (payload: { roomId: string }) => {
    const { roomId } = payload;
    const room = getRoom(roomId);

    if (!room) {
      socket.emit("error", { message: "Session not found" });
      return;
    }

    socket.emit("session-info", {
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
    });
  });

  // ─── Helper: Get scheduled sessions ──────────

  socket.on("get-scheduled-sessions", () => {
    const sessions = Array.from(scheduledSessions.values());
    socket.emit("scheduled-sessions-list", { sessions });
  });
});

// ──────────────────────────────────────────────
// Helper Functions
// ──────────────────────────────────────────────

function handleLeave(socket: any) {
  const roomId = socketToRoom.get(socket.id);
  if (!roomId) return;

  const room = getRoom(roomId);
  if (!room) return;

  // Find participant by socket
  let leavingUserId: string | null = null;
  for (const [userId, participant] of room.participants) {
    if (participant.socketId === socket.id) {
      leavingUserId = userId;
      break;
    }
  }

  // Also check pending queue
  let pendingUserId: string | null = null;
  for (const [userId, pending] of room.pendingQueue) {
    if (pending.socketId === socket.id) {
      pendingUserId = userId;
      break;
    }
  }

  if (pendingUserId) {
    room.pendingQueue.delete(pendingUserId);
    // Notify admin about queue update
    const admin = room.participants.get(room.hostId);
    if (admin) {
      io.to(admin.socketId).emit("queue-updated", {
        pending: serializePendingQueue(room.pendingQueue),
      });
    }
  }

  if (leavingUserId) {
    // If the host leaves, end the session
    if (room.hostId === leavingUserId) {
      room.status = "ended";
      io.to(roomId).emit("session-ended", {
        roomId,
        endedBy: leavingUserId,
      });
      io.in(roomId).socketsLeave(roomId);
      for (const [, participant] of room.participants) {
        socketToRoom.delete(participant.socketId);
        socketToUserId.delete(participant.socketId);
      }
      for (const [, pending] of room.pendingQueue) {
        socketToRoom.delete(pending.socketId);
        socketToUserId.delete(pending.socketId);
      }
      rooms.delete(roomId);
      scheduledSessions.delete(roomId);
      console.log(`[SESSION-ENDED] host left, room=${roomId}`);
      return;
    }

    const leavingParticipant = room.participants.get(leavingUserId);
    room.participants.delete(leavingUserId);

    socket.leave(roomId);
    socketToRoom.delete(socket.id);
    socketToUserId.delete(socket.id);

    console.log(
      `[LEAVE] userId=${leavingUserId} room=${roomId}`
    );

    // Notify remaining participants
    io.to(roomId).emit("participant-left", {
      userId: leavingUserId,
      name: leavingParticipant?.name,
      roomId,
    });
  }
}

function handleDisconnect(socket: any) {
  const roomId = socketToRoom.get(socket.id);
  if (!roomId) return;

  const room = getRoom(roomId);
  if (!room) {
    socketToRoom.delete(socket.id);
    socketToUserId.delete(socket.id);
    return;
  }

  // Find participant by socket ID
  let disconnectedUserId: string | null = null;
  for (const [userId, participant] of room.participants) {
    if (participant.socketId === socket.id) {
      disconnectedUserId = userId;
      break;
    }
  }

  // Check pending queue too
  let pendingUserId: string | null = null;
  for (const [userId, pending] of room.pendingQueue) {
    if (pending.socketId === socket.id) {
      pendingUserId = userId;
      break;
    }
  }

  if (pendingUserId) {
    room.pendingQueue.delete(pendingUserId);
    // Notify admin about queue update
    const admin = room.participants.get(room.hostId);
    if (admin) {
      io.to(admin.socketId).emit("queue-updated", {
        pending: serializePendingQueue(room.pendingQueue),
      });
    }
  }

  if (disconnectedUserId) {
    // If host disconnects, end the session
    if (room.hostId === disconnectedUserId) {
      room.status = "ended";
      io.to(roomId).emit("session-ended", {
        roomId,
        endedBy: disconnectedUserId,
      });
      io.in(roomId).socketsLeave(roomId);
      for (const [, participant] of room.participants) {
        socketToRoom.delete(participant.socketId);
        socketToUserId.delete(participant.socketId);
      }
      for (const [, pending] of room.pendingQueue) {
        socketToRoom.delete(pending.socketId);
        socketToUserId.delete(pending.socketId);
      }
      rooms.delete(roomId);
      scheduledSessions.delete(roomId);
      console.log(
        `[SESSION-ENDED] host disconnected, room=${roomId}`
      );
      return;
    }

    // Remove participant from room
    const participant = room.participants.get(disconnectedUserId);
    room.participants.delete(disconnectedUserId);
    socketToRoom.delete(socket.id);
    socketToUserId.delete(socket.id);

    console.log(
      `[DISCONNECT-PARTICIPANT] userId=${disconnectedUserId} room=${roomId}`
    );

    // Notify remaining participants
    io.to(roomId).emit("participant-left", {
      userId: disconnectedUserId,
      name: participant?.name,
      roomId,
    });
  }
}
