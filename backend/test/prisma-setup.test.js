const test = require("node:test");
const assert = require("node:assert/strict");

const { prisma } = require("../lib/prisma");
const userModel = require("../models/authModel");
const meetingModel = require("../models/meetingModel");

test("Prisma client is initialized", () => {
  assert.ok(prisma);
});

test("User model is relational and Supabase-ready", () => {
  assert.equal(userModel.orm, "Prisma");
  assert.equal(userModel.database, "PostgreSQL / Supabase");
  assert.equal(userModel.fields.username, "String @unique");
});

test("Meeting model includes duration and participant tracking", () => {
  assert.equal(meetingModel.orm, "Prisma");
  assert.equal(meetingModel.fields.duration_seconds, "Int?");
  assert.equal(meetingModel.fields.participant_count, "Int @default(0)");
  assert.equal(meetingModel.fields.peak_participant_count, "Int @default(0)");
  assert.equal(meetingModel.relations[0].name, "host");
  assert.equal(meetingModel.relations[0].foreignKey, "hostId");
});
