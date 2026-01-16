const { AccessToken } = require("livekit-server-sdk");

const LIVEKIT_API_KEY = "API5vcS7X4bMgYA";
const LIVEKIT_API_SECRET = "SCWD6MIYClnL4qDA2loyRude3fw2BEclSyJvWMEgKy";

const createLiveKitToken = async ({
  roomName,
  userId,
  userName,
  isHost,
}) => {
  const at = new AccessToken(
    LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET,
    {
      identity: userId,
      name: userName,
      ttl: 60 * 60,
    }
  );

  at.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: isHost,
    canSubscribe: true,
    canPublishData: true,
  });

  return await at.toJwt(); // ✅ NOW RETURNS STRING
};

module.exports ={createLiveKitToken};