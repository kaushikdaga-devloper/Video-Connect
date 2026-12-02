const express = require("express");
require("dotenv").config();
const cors = require("cors");
const cookieParser = require("cookie-parser");
const http = require("http");
const { Server } = require("socket.io");
const { TrackSource } = require("livekit-server-sdk");
const { prisma } = require("./lib/prisma");
const { getRoomServiceClient, getAllowedTrackSources } = require("./livekit/livekitService");
const {
  connectMeetingRuntime,
  verifyMeetingIdentity,
  createMeetingIdentity,
  getMeetingRuntime,
  upsertParticipantToMeeting,
  removeParticipantFromMeeting,
  setMeetingSettings,
  setParticipantPermissions,
  getEffectiveMediaPermissions,
  assignMeetingHost,
} = require("./lib/meetingRuntime");

const app = express();
const server = http.createServer(app);

/* ===============================
   CORS CONFIGURATION (CRITICAL FIX)
================================ */
const allowedOrigins = (
  process.env.FRONTEND_URLS || "http://localhost:5173" || "https://video-connect-tau.vercel.app"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origin is not allowed by CORS"));
  },
  credentials: true, // Allow Cookies
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  // 🔥 MOBILE FIX: Explicitly allow the Authorization header
  allowedHeaders: ["Content-Type", "Authorization", "X-Meeting-Token"]
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

/* ===============================
   SOCKET.IO SETUP
================================ */
const io = new Server(server, {
  cors: corsOptions
});

app.set("io", io);

const getLocalMeetingSockets = (meetingId) => Array.from(io.sockets.sockets.values())
  .filter((socket) => socket.meeting_id === meetingId);

const applyMediaPermissions = async (
  meetingId,
  participantId,
  permissions,
  mutedSources = [],
  unmutedSources = [],
) => {
  const roomService = getRoomServiceClient();
  const allowedSources = getAllowedTrackSources(permissions);
  await roomService.updateParticipant(meetingId, participantId, {
    permission: {
      canPublish: allowedSources.length > 0,
      canPublishSources: allowedSources,
      canSubscribe: true,
      canPublishData: true,
    },
  });

  if (mutedSources.length === 0 && unmutedSources.length === 0) return;

  const participant = await roomService.getParticipant(meetingId, participantId);
  await Promise.all(participant.tracks
    .filter((track) => (
      mutedSources.includes(track.source) && !track.muted
    ) || (
      unmutedSources.includes(track.source) && track.muted
    ))
    .map((track) => roomService.mutePublishedTrack(
      meetingId,
      participantId,
      track.sid,
      mutedSources.includes(track.source),
    )));
};

const notifyMediaPermissions = async (meetingId, participantId) => {
  const room = await getMeetingRuntime(meetingId);
  const participant = room?.participants.get(participantId);
  if (!participant) return;

  const permissions = await getEffectiveMediaPermissions(
    meetingId,
    participantId,
    participantId === room.host.participantId ? "host" : "participant",
  );
  getLocalMeetingSockets(meetingId)
    .filter((socket) => socket.participantId === participantId)
    .forEach((socket) => socket.emit("media_permissions", permissions));
  io.to(meetingId).emit("participant_media_permissions", { participantId, permissions });
};

io.on("connection", (socket) => {
  console.log("⚡ Socket connected:", socket.id);

  socket.on("join_signaling", async (data = {}) => {
    const { meeting_id, meetingToken } = data;

    try {
      if (!meeting_id || !meetingToken) {
        socket.emit("join_error", { message: "A meeting identity token is required." });
        return;
      }

      let identity = verifyMeetingIdentity(meetingToken, meeting_id);
      const room = await getMeetingRuntime(meeting_id);

      if (!room || room.status !== "live") {
        socket.emit("join_error", { message: "This meeting has not started." });
        return;
      }

      if (room.participantPermissions.get(identity.participantId)?.kicked) {
        socket.emit("join_error", { message: "You have been removed from this meeting." });
        return;
      }

      if (
        identity.role === "host" &&
        (identity.userId !== room.host.userId || identity.participantId !== room.host.participantId)
      ) {
        const previousHost = room.participants.get(identity.participantId);
        if (previousHost?.userId !== identity.userId) {
          socket.emit("join_error", { message: "Host identity does not match this meeting." });
          return;
        }

        const participantToken = createMeetingIdentity({
          meetingId: meeting_id,
          userId: identity.userId,
          participantId: identity.participantId,
          username: identity.username,
          role: "participant",
          status: "active",
        });
        identity = verifyMeetingIdentity(participantToken, meeting_id);
        socket.emit("host_role_changed", { role: "participant", meetingToken: participantToken });
      }

      if (identity.role !== "host" && identity.status !== "waiting" && identity.status !== "active") {
        socket.emit("join_error", { message: "Meeting identity is not active." });
        return;
      }

      await socket.join(meeting_id);
      socket.meeting_id = meeting_id;
      socket.participantId = identity.participantId;
      socket.userId = identity.userId;
      socket.identity = identity;
      socket.hostUserId = room.host.userId;

      if (identity.status !== "waiting") {
        await upsertParticipantToMeeting(meeting_id, {
          participantId: identity.participantId,
          userId: identity.userId,
        });
        const permissions = await getEffectiveMediaPermissions(
          meeting_id,
          identity.participantId,
          identity.role,
        );
        io.to(meeting_id).emit("participant_media_permissions", {
          participantId: identity.participantId,
          permissions,
        });
        io.to(meeting_id).emit("participant_joined", {
          participantId: identity.participantId,
          userId: identity.userId,
          name: identity.username,
        });
      }

      socket.emit("media_permissions", await getEffectiveMediaPermissions(
        meeting_id,
        identity.participantId,
        identity.role,
      ));
      io.to(meeting_id).emit("meeting_host", { participantId: room.host.participantId });
      if (identity.role === "host") {
        socket.emit("meeting_settings", room.settings);
      }

      console.log(`🔗 Socket ${socket.id} joined meeting ${meeting_id} as ${identity.role}`);
    } catch (error) {
      socket.emit("join_error", { message: "Invalid meeting identity." });
    }
  });

  /* 2. CHAT MESSAGING */
  socket.on("chat_message", ({ meeting_id, message }) => {
    if (
      socket.meeting_id === meeting_id &&
      (socket.identity?.role === "host" || socket.identity?.status === "active")
    ) {
      io.to(meeting_id).emit("chat_message", message);
    }
  });

  /* 3. HOST CONTROLS */
  const verifyHost = async (candidateSocket, meetingId) => {
    if (
      candidateSocket.meeting_id !== meetingId ||
      candidateSocket.identity?.role !== "host"
    ) return false;

    const room = await getMeetingRuntime(meetingId);
    return Boolean(
      room &&
      candidateSocket.userId === room.host.userId &&
      candidateSocket.participantId === room.host.participantId
    );
  };

  const updateParticipantMedia = async (
    meetingId,
    participantId,
    changes,
    mutedSources = [],
    unmutedSources = [],
  ) => {
    const room = await getMeetingRuntime(meetingId);
    if (!room || !room.participants.has(participantId) || room.host.participantId === participantId) return false;

    await setParticipantPermissions(meetingId, participantId, changes);
    const permissions = await getEffectiveMediaPermissions(meetingId, participantId);
    await applyMediaPermissions(meetingId, participantId, permissions, mutedSources, unmutedSources);
    await notifyMediaPermissions(meetingId, participantId);
    return true;
  };

  const updateAllParticipantMedia = async (meetingId, setting, allowed) => {
    await setMeetingSettings(meetingId, { [setting]: allowed });
    const room = await getMeetingRuntime(meetingId);

    for (const participantId of room.participants.keys()) {
      if (participantId === room.host.participantId) continue;

      const permissions = await getEffectiveMediaPermissions(meetingId, participantId);
      const mutedSources = [
        ...(!permissions.audio ? [TrackSource.MICROPHONE] : []),
        ...(!permissions.video ? [TrackSource.CAMERA] : []),
        ...(!permissions.screenShare ? [TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO] : []),
      ];
      try {
        await applyMediaPermissions(meetingId, participantId, permissions, mutedSources);
        await notifyMediaPermissions(meetingId, participantId);
      } catch (error) {
        console.error(`Unable to update media permissions for ${participantId}:`, error.message);
      }
    }
  };

  socket.on("mute_participant", async ({ meeting_id, participantId, mute }) => {
    if (!(await verifyHost(socket, meeting_id))) return;

    try {
      const changed = await updateParticipantMedia(
        meeting_id,
        participantId,
        { audioAllowed: !mute },
        mute ? [TrackSource.MICROPHONE] : [],
        mute ? [] : [TrackSource.MICROPHONE],
      );
      if (!changed) return;
      io.to(meeting_id).emit("mute_request", { participantId, mute, timestamp: Date.now() });
    } catch (error) {
      socket.emit("host_action_error", { message: "Unable to update participant audio." });
      console.error("Mute participant failed:", error.message);
    }
  });

  socket.on("toggle_video", async ({ meeting_id, participantId, videoOff }) => {
    if (!(await verifyHost(socket, meeting_id))) return;

    try {
      const changed = await updateParticipantMedia(
        meeting_id,
        participantId,
        { videoAllowed: !videoOff },
        videoOff ? [TrackSource.CAMERA] : [],
        videoOff ? [] : [TrackSource.CAMERA],
      );
      if (!changed) return;
      io.to(meeting_id).emit("video_toggle", { participantId, videoOff, timestamp: Date.now() });
    } catch (error) {
      socket.emit("host_action_error", { message: "Unable to update participant video." });
      console.error("Toggle participant video failed:", error.message);
    }
  });

  socket.on("mute_all", async ({ meeting_id, allowUnmute }) => {
    if (!(await verifyHost(socket, meeting_id))) return;

    await setMeetingSettings(meeting_id, { allowUnmute: Boolean(allowUnmute) });
    const room = await getMeetingRuntime(meeting_id);
    for (const participantId of room.participants.keys()) {
      if (participantId === room.host.participantId) continue;
      const permissions = await getEffectiveMediaPermissions(meeting_id, participantId);
      try {
        await applyMediaPermissions(meeting_id, participantId, permissions, [TrackSource.MICROPHONE]);
        await notifyMediaPermissions(meeting_id, participantId);
      } catch (error) {
        console.error(`Unable to mute ${participantId}:`, error.message);
      }
    }

    for (const participantId of room.participants.keys()) {
      if (participantId === room.host.participantId) continue;
      getLocalMeetingSockets(meeting_id)
        .filter((participantSocket) => participantSocket.participantId === participantId)
        .forEach((participantSocket) => participantSocket.emit("mute_all_request", {
          allowUnmute: Boolean(allowUnmute),
          timestamp: Date.now(),
        }));
    }
    io.to(meeting_id).emit("meeting_settings", (await getMeetingRuntime(meeting_id)).settings);
  });

  socket.on("video_permissions_all", async ({ meeting_id, allowed }) => {
    if (!(await verifyHost(socket, meeting_id))) return;
    await updateAllParticipantMedia(
      meeting_id,
      "allowVideo",
      Boolean(allowed),
    );
    const room = await getMeetingRuntime(meeting_id);
    for (const participantId of room.participants.keys()) {
      if (participantId === room.host.participantId) continue;
      getLocalMeetingSockets(meeting_id)
        .filter((participantSocket) => participantSocket.participantId === participantId)
        .forEach((participantSocket) => participantSocket.emit("video_stop_all_request", {
          allowed: Boolean(allowed),
          timestamp: Date.now(),
        }));
    }
    io.to(meeting_id).emit("meeting_settings", (await getMeetingRuntime(meeting_id)).settings);
  });

  socket.on("stop_video_all", async ({ meeting_id }) => {
    if (!(await verifyHost(socket, meeting_id))) return;
    await updateAllParticipantMedia(meeting_id, "allowVideo", false);
    const room = await getMeetingRuntime(meeting_id);
    for (const participantId of room.participants.keys()) {
      if (participantId === room.host.participantId) continue;
      getLocalMeetingSockets(meeting_id)
        .filter((participantSocket) => participantSocket.participantId === participantId)
        .forEach((participantSocket) => participantSocket.emit("video_stop_all_request", {
          allowed: false,
          timestamp: Date.now(),
        }));
    }
    io.to(meeting_id).emit("meeting_settings", (await getMeetingRuntime(meeting_id)).settings);
  });

  socket.on("screen_share_all", async ({ meeting_id, allowed }) => {
    if (!(await verifyHost(socket, meeting_id))) return;
    await updateAllParticipantMedia(
      meeting_id,
      "allowScreenShareAll",
      Boolean(allowed),
    );
    io.to(meeting_id).emit("meeting_settings", (await getMeetingRuntime(meeting_id)).settings);
  });

  socket.on("screen_share_participant", async ({ meeting_id, participantId, allowed }) => {
    if (!(await verifyHost(socket, meeting_id))) return;
    try {
      const changed = await updateParticipantMedia(
        meeting_id,
        participantId,
        { screenShareAllowed: Boolean(allowed) },
        allowed ? [] : [TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO],
      );
      if (changed) {
        io.to(meeting_id).emit("screen_share_permission_changed", { participantId, allowed: Boolean(allowed) });
      }
    } catch (error) {
      socket.emit("host_action_error", { message: "Unable to update screen-share permission." });
      console.error("Screen-share permission update failed:", error.message);
    }
  });

  socket.on("kick_participant", async ({ meeting_id, participantId }) => {
    if (!(await verifyHost(socket, meeting_id))) return;

    const room = await getMeetingRuntime(meeting_id);
    if (!room || participantId === room.host.participantId || !room.participants.has(participantId)) return;

    try {
      await setParticipantPermissions(meeting_id, participantId, { kicked: true });
      await applyMediaPermissions(meeting_id, participantId, { audio: false, video: false, screenShare: false });
    } catch (error) {
      console.error("Unable to revoke kicked participant media:", error.message);
    }

    const targetSockets = getLocalMeetingSockets(meeting_id)
      .filter((targetSocket) => targetSocket.participantId === participantId);
    targetSockets.forEach((targetSocket) => {
      targetSocket.emit("kicked", { participantId, message: "You have been removed from the meeting by the host." });
      targetSocket.disconnect(true);
    });

    try {
      await getRoomServiceClient().removeParticipant(meeting_id, participantId);
    } catch (error) {
      console.warn("LiveKit participant was already disconnected:", error.message);
    }

    io.to(meeting_id).emit("participant_kicked", { participantId });
  });

  socket.on("assign_host", async ({ meeting_id, participantId }) => {
    if (!(await verifyHost(socket, meeting_id))) return;

    try {
      const room = await getMeetingRuntime(meeting_id);
      const participant = room?.participants.get(participantId);
      if (
        !participant ||
        !room.activeParticipants.has(participantId) ||
        participantId === room.host.participantId
      ) return;

      const user = await prisma.user.findUnique({
        where: { id: participant.userId },
        select: { id: true, username: true, email: true },
      });
      if (!user) {
        socket.emit("host_action_error", { message: "Host transfer requires a signed-in participant." });
        return;
      }

      const previousHost = room.host;
      await prisma.meeting.update({ where: { meeting_id }, data: { hostId: user.id } });
      const updatedRoom = await assignMeetingHost(meeting_id, { userId: user.id, participantId });
      const hostPermissions = await getEffectiveMediaPermissions(meeting_id, participantId, "host");
      await applyMediaPermissions(meeting_id, participantId, hostPermissions);
      if (previousHost.participantId !== participantId) {
        const previousHostPermissions = await getEffectiveMediaPermissions(
          meeting_id,
          previousHost.participantId,
        );
        await applyMediaPermissions(meeting_id, previousHost.participantId, previousHostPermissions);
      }

      const roomSockets = getLocalMeetingSockets(meeting_id);
      for (const roomSocket of roomSockets) {
        let role;
        let identityUser;
        if (roomSocket.participantId === participantId) {
          role = "host";
          identityUser = user;
        } else if (roomSocket.participantId === previousHost.participantId) {
          role = "participant";
          identityUser = {
            id: roomSocket.userId,
            username: roomSocket.identity.username,
          };
        } else {
          continue;
        }

        const meetingToken = createMeetingIdentity({
          meetingId: meeting_id,
          userId: identityUser.id,
          participantId: roomSocket.participantId,
          username: identityUser.username,
          role,
          status: "active",
        });
        roomSocket.identity = verifyMeetingIdentity(meetingToken, meeting_id);
        roomSocket.userId = identityUser.id;
        roomSocket.hostUserId = user.id;
        roomSocket.emit("host_role_changed", { role, meetingToken });
        if (role === "host") {
          roomSocket.emit("media_permissions", { audio: true, video: true, screenShare: true });
          roomSocket.emit("meeting_settings", updatedRoom.settings);
        } else {
          roomSocket.emit("media_permissions", await getEffectiveMediaPermissions(
            meeting_id,
            roomSocket.participantId,
          ));
        }
      }
      io.to(meeting_id).emit("meeting_host_changed", { participantId, userId: user.id });
    } catch (error) {
      socket.emit("host_action_error", { message: "Unable to transfer host privileges." });
      console.error("Host transfer failed:", error.message);
    }
  });

  socket.on("chat_disabled", async ({ meeting_id, disabled }) => {
    if (await verifyHost(socket, meeting_id)) {
      io.to(meeting_id).emit("chat_disabled", { disabled });
    }
  });

  /* 4. WAITING ROOM EVENTS */
  socket.on("waiting_participant_left", async ({ meeting_id, participant_id }) => {
    if (await verifyHost(socket, meeting_id)) {
      io.to(meeting_id).emit("waiting_participant_left", { participant_id });
    }
  });

  /* 5. DISCONNECT HANDLING */
  socket.on("disconnect", async () => {
    console.log("❌ Socket disconnected:", socket.id);
    
    if (socket.meeting_id) {
      io.to(socket.meeting_id).emit("participant_left", socket.participantId);
      await removeParticipantFromMeeting(socket.meeting_id, socket.participantId);
    }
  });

  socket.on("error", (error) => {
    console.error("Socket error:", error);
  });
});

/* ===============================
   DATABASE & SERVER START
================================ */
const startServer = async () => {
  await prisma.$connect();
  console.log("✅ Supabase/Postgres connected via Prisma");
  await connectMeetingRuntime();
  server.listen(PORT, () => {
    console.log(`🚀 Backend running on port ${PORT}`);
    console.log("🔌 Socket.io ready for connections");
  });
};

// Routes
try {
    app.use(require("./routes/authRoute"));
  app.use(require("./routes/meetingRoutes"));
} catch (e) {
    console.warn("⚠️ Warning: Routes failed to load.", e.message);
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 8000;
startServer().catch((error) => {
  console.error("❌ Backend startup failed:", error.message);
  process.exit(1);
});
