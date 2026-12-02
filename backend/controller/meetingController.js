const jwt = require("jsonwebtoken");
const { randomInt, randomUUID } = require("node:crypto");
const { prisma } = require("../lib/prisma");
const { startMeetingTimer, stopMeetingTimer } = require("../utils/meetingTimer");
const { createLiveKitToken, getRoomServiceClient } = require("../livekit/livekitService");
const {
  createMeetingRuntime,
  getMeetingRuntime,
  getEffectiveMediaPermissions,
  setParticipantPermissions,
  upsertParticipantToMeeting,
  clearMeetingRuntime,
  createMeetingIdentity,
  verifyMeetingIdentity,
} = require("../lib/meetingRuntime");

const normalizeWaitingParticipants = (value) => {
  if (Array.isArray(value)) return value;
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
};

const getUserFromRequest = async (req) => {
  const token = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice("Bearer ".length)
    : req.cookies?.token;

  if (!token) return null;

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) return null;

    const decoded = jwt.verify(token, secret);
    return prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, username: true, email: true },
    });
  } catch (error) {
    return null;
  }
};

const generateMeetingId = async () => {
  let meetingId;

  do {
    meetingId = String(randomInt(1_000_000_000, 10_000_000_000));
  } while (await prisma.meeting.findUnique({ where: { meeting_id: meetingId } }));

  return meetingId;
};

const buildMeetingToken = ({ meetingId, user, role, participantId, status = "active" }) => {
  if (!user || !user.id) {
    throw new Error("User session is required to create a meeting token.");
  }

  return createMeetingIdentity({
    meetingId,
    userId: user.id,
    participantId: participantId || user.id,
    username: user.username || user.email || user.id,
    role: role || "participant",
    status,
    sessionId: participantId || user.id,
  });
};

const resolveMediaPermissions = async (meetingId, participantId, isHost) => {
  if (isHost) {
    return { audio: true, video: true, screenShare: true };
  }

  return (await getEffectiveMediaPermissions(meetingId, participantId)) || {
    audio: true,
    video: true,
    screenShare: false,
  };
};

const createMeeting = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const { meeting_title, meeting_passcode, join_policy } = req.body;

    if (!meeting_title || !meeting_title.trim()) {
      return res.status(400).json({ message: "Meeting title is required" });
    }

    const meeting_id = await generateMeetingId();

    const meeting = await prisma.meeting.create({
      data: {
        meeting_id,
        meeting_title: meeting_title.trim(),
        hostId: req.user.id,
        meeting_passcode: meeting_passcode?.trim() || null,
        is_passcode_protected: Boolean(meeting_passcode?.trim()),
        join_policy: join_policy === "waiting_room" ? "waiting_room" : "open",
        meeting_status: "scheduled",
        waiting_participants: [],
      },
    });

    return res.status(201).json({
      message: "Meeting created successfully",
      meeting_id: meeting.meeting_id,
    });
  } catch (error) {
    console.error("Create Meeting Error:", error);
    return res.status(500).json({
      message: "Error creating meeting",
      error: error.message,
    });
  }
};

const recreateMeeting = async (req, res) => {
  try {
    const { meeting_id } = req.params;
    const previousMeeting = await prisma.meeting.findUnique({ where: { meeting_id } });

    if (!previousMeeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (previousMeeting.hostId !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (!["ended", "expired", "deleted"].includes(previousMeeting.meeting_status)) {
      return res.status(409).json({ message: "Only finished meetings can be recreated" });
    }

    const newMeeting = await prisma.meeting.create({
      data: {
        meeting_id: await generateMeetingId(),
        meeting_title: previousMeeting.meeting_title,
        hostId: previousMeeting.hostId,
        meeting_passcode: previousMeeting.meeting_passcode,
        is_passcode_protected: previousMeeting.is_passcode_protected,
        join_policy: previousMeeting.join_policy,
        meeting_status: "scheduled",
        max_duration_seconds: previousMeeting.max_duration_seconds,
        waiting_participants: [],
      },
      select: { meeting_id: true },
    });

    return res.status(201).json({
      message: "A new meeting was created with the same settings",
      meeting_id: newMeeting.meeting_id,
    });
  } catch (error) {
    console.error("Recreate Meeting Error:", error);
    return res.status(500).json({ message: "Unable to recreate meeting" });
  }
};

const joinMeeting = async (req, res) => {
  try {
    const { meeting_id, passcode, guestName } = req.body;

    if (!meeting_id) {
      return res.status(400).json({ message: "Meeting ID is required" });
    }

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });

    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    const currentUser = req.user || await getUserFromRequest(req);
    const isHost = Boolean(currentUser && meeting.hostId === currentUser.id);
    const activeRuntime = meeting.meeting_status === "ongoing"
      ? await getMeetingRuntime(meeting_id)
      : null;

    if (!isHost && ["ended", "expired", "deleted"].includes(meeting.meeting_status)) {
      return res.status(410).json({ message: "Meeting is no longer active" });
    }

    if (!isHost && meeting.meeting_status !== "ongoing") {
      return res.status(403).json({ message: "Meeting has not started yet" });
    }

    if (meeting.is_passcode_protected && !isHost && meeting.meeting_passcode !== passcode) {
      return res.status(401).json({ message: "Invalid passcode" });
    }

    const participantId = isHost
      ? activeRuntime?.host.userId === currentUser.id
        ? activeRuntime.host.participantId
        : currentUser.id
      : `guest_${randomUUID()}`;
    const name = isHost ? currentUser.username : guestName || "Guest";

    if (meeting.join_policy === "waiting_room" && !isHost) {
      const waitingParticipants = normalizeWaitingParticipants(meeting.waiting_participants);
      const alreadyWaiting = waitingParticipants.some((participant) => participant.participant_id === participantId);

      if (!alreadyWaiting) {
        waitingParticipants.push({
          participant_id: participantId,
          name,
          joined_at: new Date().toISOString(),
          userId: currentUser?.id || null,
        });

        await prisma.meeting.update({
          where: { meeting_id },
          data: { waiting_participants: waitingParticipants },
        });
      }

      req.app.get("io").to(meeting_id).emit("host_notification", {
        type: "user_waiting",
        user: { participant_id: participantId, name },
      });

      const guestIdentity = buildMeetingToken({
        meetingId: meeting.meeting_id,
        user: currentUser || { id: participantId, username: name, email: `${participantId}@guest.local` },
        role: "participant",
        participantId,
        status: "waiting",
      });

      return res.json({
        waiting: true,
        participantId,
        guestName: name,
        meetingToken: guestIdentity,
      });
    }

    const meetingToken = buildMeetingToken({
      meetingId: meeting.meeting_id,
      user: currentUser || { id: participantId, username: name, email: `${participantId}@guest.local` },
      role: isHost ? "host" : "participant",
      participantId,
    });

    const livekitToken = await createLiveKitToken({
      roomName: meeting.meeting_id,
      userId: participantId,
      userName: name,
      isHost,
      mediaPermissions: await resolveMediaPermissions(meeting_id, participantId, isHost),
      canPublish: true,
      canSubscribe: true,
    });

    return res.json({
      token: livekitToken,
      meetingToken,
      livekitUrl: process.env.LIVEKIT_URL,
      isHost,
      participantId,
      waiting: false,
    });
  } catch (error) {
    console.error("Join Meeting Error:", error);
    return res.status(500).json({ message: "Join failed", error: error.message });
  }
};

const getMeetingHistory = async (req, res) => {
  try {
    const meetings = await prisma.meeting.findMany({
      where: { hostId: req.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        meeting_id: true,
        meeting_title: true,
        meeting_status: true,
        createdAt: true,
        join_policy: true,
        started_at: true,
        ended_at: true,
        duration_seconds: true,
        participant_count: true,
        peak_participant_count: true,
        ended_reason: true,
      },
    });

    return res.json(meetings);
  } catch (error) {
    console.error("Get Meeting History Error:", error);
    return res.status(500).json({ message: "Failed to fetch meetings" });
  }
};

const startMeeting = async (req, res) => {
  try {
    const { meeting_id } = req.params;

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.hostId !== req.user.id) {
      return res.status(403).json({ message: "Only the host can start this meeting" });
    }

    if (meeting.meeting_status === "ongoing") {
      return res.status(409).json({ message: "Meeting already started" });
    }

    if (["ended", "expired", "deleted"].includes(meeting.meeting_status)) {
      return res.status(400).json({ message: "Meeting cannot be started" });
    }

    const startedAt = new Date();
    const duration = meeting.max_duration_seconds || 7200;
    await createMeetingRuntime(meeting_id, {
      hostUserId: req.user.id,
      hostParticipantId: req.user.id,
      startedAt,
      durationSeconds: duration,
    });

    let updatedMeeting;
    try {
      updatedMeeting = await prisma.meeting.update({
        where: { meeting_id },
        data: {
          meeting_status: "ongoing",
          started_at: startedAt,
        },
      });
    } catch (error) {
      await clearMeetingRuntime(meeting_id);
      throw error;
    }

    startMeetingTimer(req.app.get("io"), meeting_id, duration);

    req.app.get("io").to(meeting_id).emit("meeting_started", {
      startedAt: updatedMeeting.started_at,
      duration,
    });

    return res.json({
      message: "Meeting started",
      startedAt: updatedMeeting.started_at,
      duration,
    });
  } catch (error) {
    console.error("Start Meeting Error:", error);
    return res.status(500).json({ message: "Unable to start meeting" });
  }
};

const endMeeting = async (req, res) => {
  try {
    const { meeting_id } = req.params;

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.hostId !== req.user.id) {
      return res.status(403).json({ message: "Only the host can end this meeting" });
    }

    const endedAt = new Date();
    const runtime = await getMeetingRuntime(meeting_id);
    const startedAt = meeting.started_at || (runtime?.startedAt ? new Date(runtime.startedAt) : null);
    const updatedMeeting = await prisma.meeting.update({
      where: { meeting_id },
      data: {
        meeting_status: "ended",
        ended_at: endedAt,
        ended_reason: "host_ended",
        duration_seconds: startedAt ? Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000) : null,
        participant_count: runtime?.participantCount ?? meeting.participant_count,
        peak_participant_count: runtime?.peakParticipantCount ?? meeting.peak_participant_count,
      },
    });

    stopMeetingTimer(meeting_id);
    await clearMeetingRuntime(meeting_id);
    req.app.get("io").to(meeting_id).emit("meeting_ended", {
      meetingId: meeting_id,
      endedAt,
      message: "Meeting ended by host",
    });
    const sockets = await req.app.get("io").in(meeting_id).fetchSockets();
    sockets.forEach((socket) => socket.disconnect(true));

    return res.json({ message: "Meeting ended", meeting: updatedMeeting });
  } catch (error) {
    console.error("End Meeting Error:", error);
    return res.status(500).json({ message: "Unable to end meeting" });
  }
};

const deleteMeeting = async (req, res) => {
  try {
    const { meeting_id } = req.params;

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.hostId !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    await prisma.meeting.update({
      where: { meeting_id },
      data: { meeting_status: "deleted" },
    });

    stopMeetingTimer(meeting_id);
    await clearMeetingRuntime(meeting_id);
    return res.json({ message: "Meeting deleted successfully" });
  } catch (error) {
    console.error("Delete Meeting Error:", error);
    return res.status(500).json({ message: "Error deleting meeting" });
  }
};

const meetingDetails = async (req, res) => {
  try {
    const { meeting_id } = req.params;

    const meeting = await prisma.meeting.findUnique({
      where: { meeting_id },
      select: {
        meeting_id: true,
        meeting_title: true,
        meeting_passcode: true,
        join_policy: true,
        meeting_status: true,
        max_duration_seconds: true,
        started_at: true,
        ended_at: true,
        duration_seconds: true,
        participant_count: true,
        peak_participant_count: true,
        ended_reason: true,
        hostId: true,
        createdAt: true,
      },
    });

    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.hostId !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    return res.json(meeting);
  } catch (error) {
    console.error("Meeting Details Error:", error);
    return res.status(500).json({ message: "Error fetching meeting details" });
  }
};

const meetingJoinInfo = async (req, res) => {
  try {
    const { meeting_id } = req.params;

    const meeting = await prisma.meeting.findUnique({
      where: { meeting_id },
      select: {
        meeting_id: true,
        meeting_title: true,
        meeting_status: true,
        hostId: true,
        join_policy: true,
      },
    });

    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    return res.json(meeting);
  } catch (error) {
    console.error("Meeting Join Info Error:", error);
    return res.status(500).json({ message: "Error fetching meeting info" });
  }
};

const getLiveKitToken = async (req, res) => {
  try {
    const { meeting_id } = req.params;

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.meeting_status !== "ongoing") {
      return res.status(403).json({ message: "Meeting not started" });
    }

    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const isHost = meeting.hostId === req.user.id;
    const runtime = await getMeetingRuntime(meeting_id);
    if (!runtime) {
      return res.status(403).json({ message: "Meeting runtime is unavailable" });
    }

    const participant = isHost
      ? runtime.participants.get(runtime.host.participantId)
      : Array.from(runtime.participants.values()).find((entry) => entry.userId === req.user.id);
    if (!participant) {
      return res.status(403).json({ message: "Participant is not admitted to this meeting" });
    }
    if (runtime.participantPermissions.get(participant.participantId)?.kicked) {
      return res.status(410).json({ message: "You have been removed from this meeting" });
    }

    const token = await createLiveKitToken({
      roomName: meeting_id,
      userId: participant.participantId,
      userName: req.user.username,
      isHost,
      mediaPermissions: await resolveMediaPermissions(meeting_id, participant.participantId, isHost),
      canPublish: true,
      canSubscribe: true,
    });

    return res.json({ token, livekitUrl: process.env.LIVEKIT_URL, isHost });
  } catch (error) {
    console.error("Token Generation Error:", error);
    return res.status(500).json({ message: "Failed to generate token", error: error.message });
  }
};

const admitParticipant = async (req, res) => {
  try {
    const { meeting_id } = req.params;
    const { participant_id, name } = req.body;

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.hostId !== req.user.id) {
      return res.status(403).json({ message: "Only host can admit users" });
    }

    if (!participant_id) {
      return res.status(400).json({ message: "Participant ID is required" });
    }

    const waitingList = normalizeWaitingParticipants(meeting.waiting_participants);
    const waitingUser = waitingList.find((participant) => participant.participant_id === participant_id);
    if (!waitingUser) {
      return res.status(404).json({ message: "Waiting participant not found" });
    }

    const waitingParticipants = waitingList.filter(
      (participant) => participant.participant_id !== participant_id,
    );

    await prisma.meeting.update({
      where: { meeting_id },
      data: { waiting_participants: waitingParticipants },
    });

    await upsertParticipantToMeeting(meeting_id, {
      participantId: participant_id,
      userId: waitingUser.userId || participant_id,
    });

    const token = await createLiveKitToken({
      roomName: meeting_id,
      userId: participant_id,
      userName: name || "Guest",
      isHost: false,
      mediaPermissions: await resolveMediaPermissions(meeting_id, participant_id, false),
      canPublish: true,
      canSubscribe: true,
    });

    const meetingToken = buildMeetingToken({
      meetingId: meeting_id,
      user: {
        id: waitingUser.userId || participant_id,
        username: name || waitingUser.name || "Guest",
      },
      role: "participant",
      participantId: participant_id,
      status: "active",
    });

    const io = req.app.get("io");
    io.to(meeting_id).emit("admission_granted", {
      participantId: participant_id,
      token,
      livekitUrl: process.env.LIVEKIT_URL,
      meetingToken,
    });

    io.to(meeting_id).emit("participant_admitted", {
      participantId: participant_id,
      name: name || "Guest",
    });

    return res.json({ message: "User admitted", token });
  } catch (error) {
    console.error("Admit Error:", error);
    return res.status(500).json({ message: "Failed to admit user" });
  }
};

const getWaitingParticipants = async (req, res) => {
  try {
    const { meeting_id } = req.params;

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.hostId !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    const waitingParticipants = normalizeWaitingParticipants(meeting.waiting_participants);

    return res.json({ waitingParticipants, count: waitingParticipants.length });
  } catch (error) {
    console.error("Get Waiting Participants Error:", error);
    return res.status(500).json({ message: "Failed to fetch waiting participants" });
  }
};

const getActiveParticipants = async (req, res) => {
  try {
    const { meeting_id } = req.params;

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (req.user && meeting.hostId !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    const room = await getMeetingRuntime(meeting_id);
    const participants = room ? Array.from(room.activeParticipants.values()) : [];

    return res.json({ participants, count: participants.length });
  } catch (error) {
    console.error("Get Active Participants Error:", error);
    return res.status(500).json({ message: "Failed to fetch participants" });
  }
};

const rejectParticipant = async (req, res) => {
  try {
    const { meeting_id } = req.params;
    const { participant_id } = req.body;

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.hostId !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const waitingParticipants = normalizeWaitingParticipants(meeting.waiting_participants).filter(
      (participant) => participant.participant_id !== participant_id,
    );

    await prisma.meeting.update({
      where: { meeting_id },
      data: { waiting_participants: waitingParticipants },
    });

    req.app.get("io").to(meeting_id).emit("admission_rejected", {
      participantId: participant_id,
      message: "Host rejected your request",
    });

    req.app.get("io").to(meeting_id).emit("waiting_participant_left", { participant_id });

    return res.json({ message: "User rejected" });
  } catch (error) {
    console.error("Reject Error:", error);
    return res.status(500).json({ message: "Failed to reject user" });
  }
};

const getToken = async (req, res) => {
  try {
    const { meeting_id } = req.params;
    const { participantId } = req.query;
    const meetingToken = req.headers["x-meeting-token"];

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    const currentUser = await getUserFromRequest(req);
    const isHost = currentUser && meeting.hostId === currentUser.id;

    if (isHost) {
      const runtime = await getMeetingRuntime(meeting_id);
      const hostParticipantId = runtime?.host.userId === currentUser.id
        ? runtime.host.participantId
        : currentUser.id;
      const token = await createLiveKitToken({
        roomName: meeting_id,
        userId: hostParticipantId,
        userName: currentUser.username,
        isHost: true,
        mediaPermissions: await resolveMediaPermissions(meeting_id, hostParticipantId, true),
        canPublish: true,
        canSubscribe: true,
      });

      return res.json({
        token,
        livekitUrl: process.env.LIVEKIT_URL,
        isHost: true,
        participantId: hostParticipantId,
        meetingToken: buildMeetingToken({
          meetingId: meeting_id,
          user: currentUser,
          role: "host",
          participantId: hostParticipantId,
        }),
      });
    }

    if (!participantId || !meetingToken) {
      return res.status(401).json({ message: "A valid meeting identity is required" });
    }

    let identity = verifyMeetingIdentity(meetingToken, meeting_id);
    if (identity.role !== "participant" || identity.participantId !== participantId) {
      if (identity.role !== "host") {
        return res.status(401).json({ message: "Meeting identity does not match the participant" });
      }
    }

    const runtime = await getMeetingRuntime(meeting_id);
    if (runtime?.participantPermissions.get(participantId)?.kicked) {
      return res.status(410).json({ message: "You have been removed from this meeting" });
    }

    let currentMeetingToken = meetingToken;
    if (
      identity.role === "host" &&
      (runtime?.host.userId !== identity.userId || runtime?.host.participantId !== participantId)
    ) {
      const previousHost = runtime?.participants.get(participantId);
      if (previousHost?.userId !== identity.userId) {
        return res.status(401).json({ message: "Meeting identity is no longer valid" });
      }

      currentMeetingToken = buildMeetingToken({
        meetingId: meeting_id,
        user: { id: identity.userId, username: identity.username },
        role: "participant",
        participantId,
        status: "active",
      });
      identity = verifyMeetingIdentity(currentMeetingToken, meeting_id);
    }

    if (identity.role !== "participant" || identity.participantId !== participantId) {
      return res.status(401).json({ message: "Meeting identity does not match the participant" });
    }

    const waitingParticipants = normalizeWaitingParticipants(meeting.waiting_participants);
    const waitingMatch = waitingParticipants.find((item) => item.participant_id === participantId);

    if (identity.status === "waiting" && waitingMatch) {
      return res.json({
        waiting: true,
        guestName: waitingMatch.name,
        participantId,
        meetingToken: currentMeetingToken,
      });
    }

    const admittedParticipant = runtime?.participants.get(participantId);
    if (identity.status === "waiting" && admittedParticipant?.userId === identity.userId) {
      const activeMeetingToken = buildMeetingToken({
        meetingId: meeting_id,
        user: { id: identity.userId, username: identity.username },
        role: "participant",
        participantId,
        status: "active",
      });
      return res.json({
        waiting: false,
        token: await createLiveKitToken({
          roomName: meeting_id,
          userId: participantId,
          userName: identity.username || "Guest",
          isHost: false,
          mediaPermissions: await resolveMediaPermissions(meeting_id, participantId, false),
          canPublish: true,
          canSubscribe: true,
        }),
        livekitUrl: process.env.LIVEKIT_URL,
        isHost: false,
        participantId,
        meetingToken: activeMeetingToken,
      });
    }

    if (identity.status !== "active" || meeting.meeting_status !== "ongoing") {
      return res.status(403).json({ message: "Meeting identity is not admitted to an active meeting" });
    }

    const token = await createLiveKitToken({
      roomName: meeting_id,
      userId: participantId,
      userName: "Guest",
      isHost: false,
      mediaPermissions: await resolveMediaPermissions(meeting_id, participantId, false),
      canPublish: true,
      canSubscribe: true,
    });

    return res.json({
      token,
      livekitUrl: process.env.LIVEKIT_URL,
      isHost: false,
      participantId,
      waiting: false,
      meetingToken: currentMeetingToken,
    });
  } catch (error) {
    console.error("GetToken Error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

const kickParticipant = async (req, res) => {
  try {
    const { meeting_id } = req.params;
    const { participant_id } = req.body;

    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.hostId !== req.user.id) {
      return res.status(403).json({ message: "Only host can kick participants" });
    }

    const runtime = await getMeetingRuntime(meeting_id);
    if (!participant_id || !runtime?.activeParticipants.has(participant_id)) {
      return res.status(404).json({ message: "Active participant not found" });
    }
    if (runtime.host.participantId === participant_id) {
      return res.status(400).json({ message: "The host cannot be kicked" });
    }

    await setParticipantPermissions(meeting_id, participant_id, { kicked: true });

    const roomService = getRoomServiceClient();
    const results = await Promise.allSettled([
      roomService.updateParticipant(meeting_id, participant_id, {
        permission: { canPublish: false, canPublishSources: [], canSubscribe: false },
      }),
      roomService.removeParticipant(meeting_id, participant_id),
    ]);
    results.forEach((result) => {
      if (result.status === "rejected") {
        console.warn("LiveKit kick operation did not complete:", result.reason.message);
      }
    });

    const io = req.app.get("io");
    const targetSockets = Array.from(io.sockets.sockets.values())
      .filter((socket) => socket.meeting_id === meeting_id)
      .filter((socket) => socket.participantId === participant_id);
    targetSockets.forEach((socket) => {
      socket.emit("kicked", {
        participantId: participant_id,
        message: "You have been removed from the meeting by the host",
      });
      socket.disconnect(true);
    });

    io.to(meeting_id).emit("participant_kicked", {
      participantId: participant_id,
      message: "Participant removed by host",
    });

    return res.json({ message: "Participant kicked successfully" });
  } catch (error) {
    console.error("Kick Error:", error);
    return res.status(500).json({ message: "Failed to kick participant" });
  }
};

const verifyHostStatus = async (req, res) => {
  try {
    const { meeting_id } = req.params;
    const meeting = await prisma.meeting.findUnique({ where: { meeting_id } });

    if (!meeting) {
      return res.status(404).json({ isHost: false });
    }

    const user = await getUserFromRequest(req);
    if (!user) {
      return res.json({ isHost: false });
    }

    return res.json({ isHost: meeting.hostId === user.id });
  } catch (error) {
    console.error("Verify Host Error:", error);
    return res.json({ isHost: false });
  }
};

module.exports = {
  createMeeting,
  recreateMeeting,
  joinMeeting,
  getMeetingHistory,
  meetingDetails,
  meetingJoinInfo,
  startMeeting,
  endMeeting,
  deleteMeeting,
  getLiveKitToken,
  admitParticipant,
  getWaitingParticipants,
  getActiveParticipants,
  rejectParticipant,
  getToken,
  kickParticipant,
  verifyHostStatus,
};
