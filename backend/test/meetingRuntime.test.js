const test = require("node:test");
const assert = require("node:assert/strict");

const {
  activeMeetings,
  createMeetingRuntime,
  upsertParticipantToMeeting,
  getMeetingRuntime,
  clearMeetingRuntime,
  createMeetingIdentity,
  verifyMeetingIdentity,
  removeParticipantFromMeeting,
} = require("../lib/meetingRuntime");

process.env.JWT_SECRET ||= "test-meeting-secret";

test("meeting runtime creates and stores host room state", async () => {
  const meetingId = "TESTROOM_123";
  const room = await createMeetingRuntime(meetingId, {
    hostUserId: "user_1",
    hostParticipantId: "host_1",
    startedAt: new Date("2026-01-01T00:00:00.000Z"),
    durationSeconds: 1800,
  });

  assert.ok(activeMeetings.has(meetingId));
  assert.equal(room.meetingId, meetingId);
  assert.equal(room.host.userId, "user_1");
  assert.equal(room.startedAt, "2026-01-01T00:00:00.000Z");
  assert.equal(room.participantCount, 1);
  await clearMeetingRuntime(meetingId);
});

test("meeting identity can be signed and verified for a host session", () => {
  const token = createMeetingIdentity({
    meetingId: "TESTROOM_123",
    userId: "user_1",
    participantId: "host_session_1",
    username: "Alice",
    role: "host",
    status: "active",
  });

  const payload = verifyMeetingIdentity(token, "TESTROOM_123");

  assert.equal(payload.role, "host");
  assert.equal(payload.status, "active");
  assert.equal(payload.userId, "user_1");
  assert.equal(payload.participantId, "host_session_1");

  const waitingToken = createMeetingIdentity({
    meetingId: "TESTROOM_123",
    userId: "user_2",
    participantId: "guest_2",
    role: "participant",
    status: "waiting",
  });
  assert.equal(verifyMeetingIdentity(waitingToken).status, "waiting");
});

test("participants can be removed from active runtime state", async () => {
  const meetingId = "TESTROOM_456";
  await createMeetingRuntime(meetingId, {
    hostUserId: "user_1",
    hostParticipantId: "host_1",
  });
  await upsertParticipantToMeeting(meetingId, {
    participantId: "guest_1",
    userId: "user_2",
  });
  await upsertParticipantToMeeting(meetingId, {
    participantId: "guest_1",
    userId: "user_2",
  });

  const removed = await removeParticipantFromMeeting(meetingId, "guest_1");
  const room = await getMeetingRuntime(meetingId);

  assert.equal(removed, true);
  assert.equal(room.activeParticipants.has("guest_1"), false);
  assert.equal(room.participants.has("guest_1"), true);
  assert.equal(room.participantCount, 2);
  assert.equal(room.activeParticipantCount, 1);
  assert.equal(room.peakParticipantCount, 2);
  await clearMeetingRuntime(meetingId);
});
