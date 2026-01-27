const { AccessToken } = require("livekit-server-sdk");

const createLiveKitToken = async ({ roomName, userId, userName, isHost }) => {
  const API_KEY = process.env.LIVEKIT_API_KEY;
  const API_SECRET = process.env.LIVEKIT_API_SECRET;
  const LIVEKIT_URL = process.env.LIVEKIT_URL;

  // 🔍 DEBUGGING LOGS (Check your terminal when you run this)
  console.log("--------------------------------------------------");
  console.log("🔍 CHECKING CREDENTIALS");
  console.log("Target URL:", LIVEKIT_URL);
  console.log("Using API Key:", API_KEY ? `${API_KEY.substring(0, 6)}...` : "UNDEFINED");
  console.log("Using Secret:", API_SECRET ? `${API_SECRET.substring(0, 6)}...` : "UNDEFINED");
  console.log("--------------------------------------------------");

  if (!API_KEY || !API_SECRET || !LIVEKIT_URL) {
    throw new Error("❌ LiveKit API Keys or URL missing in .env");
  }

  const at = new AccessToken(API_KEY, API_SECRET, {
    identity: userId,
    name: userName,
    ttl: 60 * 60, 
  });

  at.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  return await at.toJwt();
};

module.exports = { createLiveKitToken };