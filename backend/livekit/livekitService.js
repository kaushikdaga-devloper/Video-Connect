const { AccessToken, RoomServiceClient, TrackSource } = require("livekit-server-sdk");

let roomServiceClient;

const maskValue = (value) => {
  if (!value) return "not set";
  if (value.length <= 8) return "***";
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
};

const getRoomServiceClient = () => {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const livekitUrl = process.env.LIVEKIT_URL;

  if (!apiKey || !apiSecret || !livekitUrl) {
    throw new Error("LiveKit API credentials and URL are required.");
  }

  if (!roomServiceClient) {
    const httpUrl = livekitUrl.replace(/^wss:/, "https:").replace(/^ws:/, "http:");
    roomServiceClient = new RoomServiceClient(httpUrl, apiKey, apiSecret);
  }

  return roomServiceClient;
};

const getAllowedTrackSources = ({ audio = true, video = true, screenShare = false } = {}) => [
  ...(audio ? [TrackSource.MICROPHONE] : []),
  ...(video ? [TrackSource.CAMERA] : []),
  ...(screenShare ? [TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO] : []),
];

const createLiveKitToken = async ({
  roomName,
  userId,
  userName,
  isHost,
  mediaPermissions = { audio: true, video: true, screenShare: true },
}) => {
  const API_KEY = process.env.LIVEKIT_API_KEY;
  const API_SECRET = process.env.LIVEKIT_API_SECRET;
  const LIVEKIT_URL = process.env.LIVEKIT_URL;

  console.log("--------------------------------------------------");
  console.log("🔍 CHECKING CREDENTIALS");
  console.log("Target URL:", LIVEKIT_URL || "not set");
  console.log("Using API Key:", maskValue(API_KEY));
  console.log("Using Secret:", maskValue(API_SECRET));
  console.log("--------------------------------------------------");

  if (!API_KEY || !API_SECRET || !LIVEKIT_URL) {
    throw new Error("❌ LiveKit API Keys or URL missing in .env");
  }

  const at = new AccessToken(API_KEY, API_SECRET, {
    identity: userId,
    name: userName,
    ttl: 60 * 60, 
  });

  const allowedSources = getAllowedTrackSources(mediaPermissions);

  at.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: allowedSources.length > 0,
    canPublishSources: allowedSources,
    canSubscribe: true,
    canPublishData: true,
  });

  return await at.toJwt();
};

module.exports = { createLiveKitToken, getRoomServiceClient, getAllowedTrackSources };