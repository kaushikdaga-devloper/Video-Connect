const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

const {
  createMeetingRuntime,
  getMeetingRuntime,
  getEffectiveMediaPermissions,
  setMeetingSettings,
  setParticipantPermissions,
  upsertParticipantToMeeting,
  removeParticipantFromMeeting,
  assignMeetingHost,
  clearMeetingRuntime,
} = require("../lib/meetingRuntime");

const createRoom = async () => {
  const meetingId = `POLICY_${randomUUID()}`;
  await createMeetingRuntime(meetingId, {
    hostUserId: "user_host",
    hostParticipantId: "participant_host",
  });
  await upsertParticipantToMeeting(meetingId, {
    participantId: "participant_guest",
    userId: "user_guest",
  });
  return meetingId;
};

test("host can disconnect without changing the assigned host", async () => {
  const meetingId = await createRoom();

  try {
    await removeParticipantFromMeeting(meetingId, "participant_host");
    const room = await getMeetingRuntime(meetingId);

    assert.equal(room.host.userId, "user_host");
    assert.equal(room.host.participantId, "participant_host");
  } finally {
    await clearMeetingRuntime(meetingId);
  }
});

test("participant media defaults allow audio and video but deny screen sharing", async () => {
  const meetingId = await createRoom();

  try {
    assert.deepEqual(await getEffectiveMediaPermissions(meetingId, "participant_guest"), {
      audio: true,
      video: true,
      screenShare: false,
    });
    assert.deepEqual(await getEffectiveMediaPermissions(meetingId, "participant_host", "host"), {
      audio: true,
      video: true,
      screenShare: true,
    });
  } finally {
    await clearMeetingRuntime(meetingId);
  }
});

test("room and individual media policies combine without granting beyond room policy", async () => {
  const meetingId = await createRoom();

  try {
    await setParticipantPermissions(meetingId, "participant_guest", {
      audioAllowed: false,
      screenShareAllowed: true,
    });

    assert.deepEqual(await getEffectiveMediaPermissions(meetingId, "participant_guest"), {
      audio: false,
      video: true,
      screenShare: true,
    });

    await setMeetingSettings(meetingId, {
      allowUnmute: false,
      allowVideo: false,
      allowScreenShareAll: false,
    });

    assert.deepEqual(await getEffectiveMediaPermissions(meetingId, "participant_guest"), {
      audio: false,
      video: false,
      screenShare: true,
    });

    await setMeetingSettings(meetingId, { allowScreenShareAll: true });
    await setParticipantPermissions(meetingId, "participant_guest", { screenShareAllowed: false });
    assert.equal((await getEffectiveMediaPermissions(meetingId, "participant_guest")).screenShare, true);
  } finally {
    await clearMeetingRuntime(meetingId);
  }
});

test("host transfer requires a registered participant and changes the stable host", async () => {
  const meetingId = await createRoom();

  try {
    const transferredRoom = await assignMeetingHost(meetingId, {
      userId: "user_guest",
      participantId: "participant_guest",
    });

    assert.equal(transferredRoom.host.userId, "user_guest");
    assert.equal(transferredRoom.host.participantId, "participant_guest");

    const missingParticipant = await assignMeetingHost(meetingId, {
      userId: "user_missing",
      participantId: "participant_missing",
    });
    assert.equal(missingParticipant, null);
  } finally {
    await clearMeetingRuntime(meetingId);
  }
});

test("kicked state is retained in runtime and survives participant disconnect", async () => {
  const meetingId = await createRoom();

  try {
    await setParticipantPermissions(meetingId, "participant_guest", { kicked: true });
    await removeParticipantFromMeeting(meetingId, "participant_guest");

    const room = await getMeetingRuntime(meetingId);
    assert.equal(room.participantPermissions.get("participant_guest").kicked, true);
    assert.equal(room.participants.has("participant_guest"), true);
    assert.equal(room.activeParticipants.has("participant_guest"), false);
  } finally {
    await clearMeetingRuntime(meetingId);
  }
});
