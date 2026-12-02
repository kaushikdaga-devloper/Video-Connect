const jwt = require("jsonwebtoken");
const { createClient } = require("redis");

const activeMeetings = new Map();
const DEFAULT_ROOM_SETTINGS = {
  allowUnmute: true,
  allowVideo: true,
  allowScreenShareAll: false,
};
const DEFAULT_PARTICIPANT_PERMISSIONS = {
  audioAllowed: true,
  videoAllowed: true,
  screenShareAllowed: false,
  kicked: false,
};
let redisClient;
let redisConnection;
let warnedAboutMemoryStore = false;

const getSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required to sign meeting identities.");
  }

  return process.env.JWT_SECRET;
};

const getRedisClient = async () => {
  if (!process.env.REDIS_URL) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("REDIS_URL is required in production.");
    }

    if (!warnedAboutMemoryStore) {
      console.warn("REDIS_URL is not configured; active meetings are using process memory.");
      warnedAboutMemoryStore = true;
    }

    return null;
  }

  if (!redisClient) {
    redisClient = createClient({ url: process.env.REDIS_URL });
    redisClient.on("error", (error) => console.error("Redis client error:", error.message));
  }

  if (!redisClient.isOpen) {
    redisConnection ||= redisClient.connect().finally(() => {
      redisConnection = null;
    });
    await redisConnection;
  }

  return redisClient;
};

const getMeetingKey = (meetingId) => `meeting:${meetingId}`;

const parseJson = (value, fallback) => {
  if (!value) return fallback;

  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
};

const toRuntimeRoom = (meetingId, fields) => {
  if (!fields || Object.keys(fields).length === 0) return null;

  const participants = new Map();
  const activeParticipants = new Map();
  const participantPermissions = new Map();

  for (const [field, userId] of Object.entries(fields)) {
    if (field.startsWith("participant:")) {
      const participantId = field.slice("participant:".length);
      participants.set(participantId, { participantId, userId });
    }
    if (field.startsWith("permissions:")) {
      const participantId = field.slice("permissions:".length);
      participantPermissions.set(participantId, {
        ...DEFAULT_PARTICIPANT_PERMISSIONS,
        ...parseJson(userId, {}),
      });
    }
  }

  for (const field of Object.keys(fields)) {
    if (field.startsWith("active:")) {
      const participantId = field.slice("active:".length);
      activeParticipants.set(participantId, participants.get(participantId));
    }
  }

  return {
    meetingId,
    status: fields.status,
    startedAt: fields.startedAt,
    durationSeconds: Number(fields.durationSeconds || 0),
    host: {
      userId: fields.hostId,
      participantId: fields.hostParticipantId || fields.hostId,
    },
    settings: { ...DEFAULT_ROOM_SETTINGS, ...parseJson(fields.roomSettings, {}) },
    participantPermissions,
    participantCount: Number(fields.participantCount || 0),
    activeParticipantCount: Number(fields.activeParticipantCount || 0),
    peakParticipantCount: Number(fields.peakParticipantCount || 0),
    participants,
    activeParticipants,
  };
};

const registerParticipantScript = `
  local participantAdded = redis.call('HSETNX', KEYS[1], 'participant:' .. ARGV[1], ARGV[2])
  if participantAdded == 1 then
    redis.call('HINCRBY', KEYS[1], 'participantCount', 1)
  end
  local activeAdded = redis.call('HSETNX', KEYS[1], 'active:' .. ARGV[1], '1')
  if activeAdded == 1 then
    local activeCount = redis.call('HINCRBY', KEYS[1], 'activeParticipantCount', 1)
    local peak = tonumber(redis.call('HGET', KEYS[1], 'peakParticipantCount') or '0')
    if activeCount > peak then
      redis.call('HSET', KEYS[1], 'peakParticipantCount', activeCount)
    end
  end
  return { participantAdded, activeAdded }
`;

const removeParticipantScript = `
  local removed = redis.call('HDEL', KEYS[1], 'active:' .. ARGV[1])
  if removed == 1 then
    redis.call('HINCRBY', KEYS[1], 'activeParticipantCount', -1)
  end
  return removed
`;

const connectMeetingRuntime = async () => getRedisClient();

const createMeetingRuntime = async (meetingId, {
  hostUserId,
  hostParticipantId = hostUserId,
  startedAt = new Date(),
  durationSeconds = 7200,
} = {}) => {
  if (!meetingId) {
    throw new Error("Meeting ID is required to create a runtime room.");
  }

  if (!hostUserId || !hostParticipantId) {
    throw new Error("Host identity is required to start a meeting runtime.");
  }

  const redis = await getRedisClient();
  const room = {
    meetingId,
    status: "live",
    startedAt: new Date(startedAt).toISOString(),
    durationSeconds,
    host: { userId: hostUserId, participantId: hostParticipantId },
    settings: { ...DEFAULT_ROOM_SETTINGS },
    participantPermissions: new Map(),
    participantCount: 0,
    activeParticipantCount: 0,
    peakParticipantCount: 0,
    participants: new Map(),
    activeParticipants: new Map(),
  };

  if (redis) {
    const key = getMeetingKey(meetingId);
    await redis.hSet(key, {
      status: "live",
      startedAt: room.startedAt,
      durationSeconds: String(durationSeconds),
      hostId: hostUserId,
      hostParticipantId,
      roomSettings: JSON.stringify(room.settings),
      participantCount: "0",
      activeParticipantCount: "0",
      peakParticipantCount: "0",
    });
    await registerParticipantToMeeting(meetingId, {
      participantId: hostParticipantId,
      userId: hostUserId,
    });
    await redis.expire(key, durationSeconds + 3600);
    return getMeetingRuntime(meetingId);
  }

  activeMeetings.set(meetingId, room);
  await registerParticipantToMeeting(meetingId, {
    participantId: hostParticipantId,
    userId: hostUserId,
  });
  return room;
};

const getMeetingRuntime = async (meetingId) => {
  const redis = await getRedisClient();
  if (redis) {
    const fields = await redis.hGetAll(getMeetingKey(meetingId));
    return toRuntimeRoom(meetingId, fields);
  }

  return activeMeetings.get(meetingId) || null;
};

const registerParticipantToMeeting = async (meetingId, { participantId, userId }) => {
  if (!meetingId || !participantId || !userId) {
    throw new Error("Meeting, participant, and user IDs are required.");
  }

  const redis = await getRedisClient();
  if (redis) {
    await redis.eval(registerParticipantScript, {
      keys: [getMeetingKey(meetingId)],
      arguments: [participantId, userId],
    });
    return getMeetingRuntime(meetingId);
  }

  const room = activeMeetings.get(meetingId);
  if (!room) return null;

  if (!room.participantPermissions.has(participantId)) {
    room.participantPermissions.set(participantId, { ...DEFAULT_PARTICIPANT_PERMISSIONS });
  }

  if (!room.participants.has(participantId)) {
    room.participants.set(participantId, { participantId, userId });
    room.participantCount += 1;
  }

  if (!room.activeParticipants.has(participantId)) {
    room.activeParticipants.set(participantId, { participantId, userId });
    room.activeParticipantCount += 1;
    room.peakParticipantCount = Math.max(room.peakParticipantCount, room.activeParticipantCount);
  }

  return room;
};

const upsertParticipantToMeeting = registerParticipantToMeeting;

const setMeetingSettings = async (meetingId, changes) => {
  const room = await getMeetingRuntime(meetingId);
  if (!room) return null;

  const settings = { ...room.settings, ...changes };
  const redis = await getRedisClient();

  if (redis) {
    await redis.hSet(getMeetingKey(meetingId), "roomSettings", JSON.stringify(settings));
  } else {
    const activeRoom = activeMeetings.get(meetingId);
    activeRoom.settings = settings;
  }

  return settings;
};

const setParticipantPermissions = async (meetingId, participantId, changes) => {
  const room = await getMeetingRuntime(meetingId);
  if (!room || !room.participants.has(participantId)) return null;

  const permissions = {
    ...DEFAULT_PARTICIPANT_PERMISSIONS,
    ...(room.participantPermissions.get(participantId) || {}),
    ...changes,
  };
  const redis = await getRedisClient();

  if (redis) {
    await redis.hSet(getMeetingKey(meetingId), `permissions:${participantId}`, JSON.stringify(permissions));
  } else {
    activeMeetings.get(meetingId).participantPermissions.set(participantId, permissions);
  }

  return permissions;
};

const getEffectiveMediaPermissions = async (meetingId, participantId, role = "participant") => {
  const room = await getMeetingRuntime(meetingId);
  if (!room) return null;
  if (role === "host" && room.host.participantId === participantId) {
    return { audio: true, video: true, screenShare: true };
  }

  const participant = {
    ...DEFAULT_PARTICIPANT_PERMISSIONS,
    ...(room.participantPermissions.get(participantId) || {}),
  };

  return {
    audio: room.settings.allowUnmute && participant.audioAllowed,
    video: room.settings.allowVideo && participant.videoAllowed,
    screenShare: room.settings.allowScreenShareAll || participant.screenShareAllowed,
  };
};

const assignMeetingHost = async (meetingId, { userId, participantId }) => {
  if (!userId || !participantId) {
    throw new Error("Host user and participant IDs are required.");
  }

  const room = await getMeetingRuntime(meetingId);
  if (!room || !room.participants.has(participantId)) return null;

  const redis = await getRedisClient();
  if (redis) {
    await redis.hSet(getMeetingKey(meetingId), {
      hostId: userId,
      hostParticipantId: participantId,
    });
  } else {
    const activeRoom = activeMeetings.get(meetingId);
    activeRoom.host = { userId, participantId };
  }

  return getMeetingRuntime(meetingId);
};

const removeParticipantFromMeeting = async (meetingId, participantId) => {
  const redis = await getRedisClient();
  if (redis) {
    const removed = await redis.eval(removeParticipantScript, {
      keys: [getMeetingKey(meetingId)],
      arguments: [participantId],
    });
    return Number(removed) === 1;
  }

  const room = activeMeetings.get(meetingId);
  if (!room || !room.activeParticipants.has(participantId)) return false;

  room.activeParticipants.delete(participantId);
  room.activeParticipantCount -= 1;
  return true;
};

const clearMeetingRuntime = async (meetingId) => {
  if (!meetingId) return false;

  const redis = await getRedisClient();
  if (redis) {
    return (await redis.del(getMeetingKey(meetingId))) > 0;
  }

  return activeMeetings.delete(meetingId);
};

const createMeetingIdentity = ({
  meetingId,
  userId,
  participantId,
  username,
  role = "participant",
  status = "active",
  sessionId,
  expiresIn = "24h",
}) => {
  if (!meetingId || !userId || !participantId) {
    throw new Error("meetingId, userId, and participantId are required for a meeting identity.");
  }

  const payload = {
    type: "meeting_session",
    meetingId,
    userId,
    participantId,
    username: username || userId,
    role,
    status,
    sessionId: sessionId || participantId,
    iat: Math.floor(Date.now() / 1000),
  };

  return jwt.sign(payload, getSecret(), { expiresIn });
};

const verifyMeetingIdentity = (token, expectedMeetingId = null) => {
  if (!token) {
    throw new Error("Meeting token is missing.");
  }

  const payload = jwt.verify(token, getSecret());

  if (payload.type !== "meeting_session") {
    throw new Error("Invalid meeting session token type.");
  }

  if (expectedMeetingId && payload.meetingId !== expectedMeetingId) {
    throw new Error("Meeting token does not belong to this room.");
  }

  return payload;
};

module.exports = {
  activeMeetings,
  connectMeetingRuntime,
  createMeetingRuntime,
  getMeetingRuntime,
  upsertParticipantToMeeting,
  setMeetingSettings,
  setParticipantPermissions,
  getEffectiveMediaPermissions,
  assignMeetingHost,
  removeParticipantFromMeeting,
  clearMeetingRuntime,
  createMeetingIdentity,
  verifyMeetingIdentity,
};
