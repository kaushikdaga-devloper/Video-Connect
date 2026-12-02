const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { TrackSource } = require("livekit-server-sdk");
const { createLiveKitToken, getAllowedTrackSources } = require("../livekit/livekitService");

process.env.LIVEKIT_API_KEY = "unit_test_api_key";
process.env.LIVEKIT_API_SECRET = "unit_test_api_secret_with_sufficient_length";
process.env.LIVEKIT_URL = "wss://unit-test.livekit.cloud";

test("allowed source selection matches the audio/video/screen-share policy", () => {
  assert.deepEqual(getAllowedTrackSources({ audio: false, video: true, screenShare: false }), [
    TrackSource.CAMERA,
  ]);
  assert.deepEqual(getAllowedTrackSources({ audio: true, video: false, screenShare: true }), [
    TrackSource.MICROPHONE,
    TrackSource.SCREEN_SHARE,
    TrackSource.SCREEN_SHARE_AUDIO,
  ]);
  assert.deepEqual(getAllowedTrackSources({ audio: false, video: false, screenShare: false }), []);
});

test("participant LiveKit JWT limits publish sources to granted permissions", async () => {
  const token = await createLiveKitToken({
    roomName: "UNIT_TEST_ROOM",
    userId: "participant_123",
    userName: "Test participant",
    isHost: false,
    mediaPermissions: { audio: false, video: true, screenShare: false },
  });
  const claims = jwt.decode(token);

  assert.equal(claims.video.room, "UNIT_TEST_ROOM");
  assert.equal(claims.video.canPublish, true);
  assert.deepEqual(claims.video.canPublishSources, ["camera"]);
  assert.equal(claims.video.canSubscribe, true);
});

test("participant with no publish permissions cannot publish tracks", async () => {
  const token = await createLiveKitToken({
    roomName: "UNIT_TEST_ROOM",
    userId: "participant_read_only",
    userName: "Read only participant",
    isHost: false,
    mediaPermissions: { audio: false, video: false, screenShare: false },
  });
  const claims = jwt.decode(token);

  assert.equal(claims.video.canPublish, false);
  assert.deepEqual(claims.video.canPublishSources, []);
});
