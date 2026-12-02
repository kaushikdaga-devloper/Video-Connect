const assert = require("node:assert/strict");
const { test } = require("node:test");
const { prisma } = require("../lib/prisma");
const { getMeetingHistory, recreateMeeting } = require("../controller/meetingController");

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("recreating a finished meeting creates a new scheduled meeting with the same settings", async (t) => {
  const previousMeeting = {
    meeting_id: "1234567890",
    meeting_title: "Weekly sync",
    hostId: "host-1",
    meeting_passcode: "room-pass",
    is_passcode_protected: true,
    join_policy: "waiting_room",
    meeting_status: "ended",
    max_duration_seconds: 3600,
  };
  let createdData;

  prisma.meeting.findUnique = async ({ where }) => (
    where.meeting_id === previousMeeting.meeting_id ? previousMeeting : null
  );
  prisma.meeting.create = async ({ data }) => {
    createdData = data;
    return { meeting_id: data.meeting_id };
  };
  t.after(() => {
    delete prisma.meeting.findUnique;
    delete prisma.meeting.create;
  });

  const res = createResponse();
  await recreateMeeting(
    { params: { meeting_id: previousMeeting.meeting_id }, user: { id: "host-1" } },
    res,
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.meeting_id, createdData.meeting_id);
  assert.notEqual(createdData.meeting_id, previousMeeting.meeting_id);
  assert.equal(createdData.meeting_title, previousMeeting.meeting_title);
  assert.equal(createdData.meeting_passcode, previousMeeting.meeting_passcode);
  assert.equal(createdData.join_policy, previousMeeting.join_policy);
  assert.equal(createdData.max_duration_seconds, previousMeeting.max_duration_seconds);
  assert.equal(createdData.meeting_status, "scheduled");
  assert.deepEqual(createdData.waiting_participants, []);
});

test("recreating a meeting is limited to its owner and finished meetings", async (t) => {
  const previousMeeting = {
    meeting_id: "1234567890",
    hostId: "host-1",
    meeting_status: "ongoing",
  };
  let createCalled = false;
  prisma.meeting.findUnique = async () => previousMeeting;
  prisma.meeting.create = async () => {
    createCalled = true;
    throw new Error("An active meeting must not be copied");
  };
  t.after(() => {
    delete prisma.meeting.findUnique;
    delete prisma.meeting.create;
  });

  const activeResponse = createResponse();
  await recreateMeeting(
    { params: { meeting_id: previousMeeting.meeting_id }, user: { id: "host-1" } },
    activeResponse,
  );
  assert.equal(activeResponse.statusCode, 409);

  const ownerResponse = createResponse();
  await recreateMeeting(
    { params: { meeting_id: previousMeeting.meeting_id }, user: { id: "another-user" } },
    ownerResponse,
  );
  assert.equal(ownerResponse.statusCode, 403);
  assert.equal(createCalled, false);
});

test("meeting history returns the persisted participant, access, and duration details", async (t) => {
  const history = [{
    meeting_id: "1234567890",
    meeting_status: "ended",
    join_policy: "open",
    participant_count: 7,
    peak_participant_count: 5,
    duration_seconds: 900,
  }];
  let selection;
  prisma.meeting.findMany = async (query) => {
    selection = query.select;
    return history;
  };
  t.after(() => {
    delete prisma.meeting.findMany;
  });

  const res = createResponse();
  await getMeetingHistory({ user: { id: "host-1" } }, res);

  assert.equal(selection.join_policy, true);
  assert.equal(selection.participant_count, true);
  assert.equal(selection.peak_participant_count, true);
  assert.equal(selection.duration_seconds, true);
  assert.equal("meeting_passcode" in selection, false);
  assert.deepEqual(res.body, history);
});
