const meetingModel = {
  name: "Meeting",
  orm: "Prisma",
  database: "PostgreSQL / Supabase",
  description: "Relational meeting model for the Supabase/Postgres database.",
  fields: {
    id: "String @id @default(uuid())",
    meeting_id: "String @unique",
    meeting_title: "String",
    hostId: "String",
    meeting_passcode: "String?",
    is_passcode_protected: "Boolean @default(false)",
    join_policy: "MeetingJoinPolicy @default(open)",
    meeting_status: "MeetingStatus @default(scheduled)",
    started_at: "DateTime?",
    ended_at: "DateTime?",
    duration_seconds: "Int?",
    participant_count: "Int @default(0)",
    peak_participant_count: "Int @default(0)",
    max_duration_seconds: "Int @default(7200)",
    ended_reason: "String?",
    recording_status: "RecordingStatus @default(not_started)",
    waiting_participants: "Json? @default(\"[]\")",
    createdAt: "DateTime @default(now())",
    updatedAt: "DateTime @updatedAt",
  },
  relations: [
    {
      name: "host",
      type: "User",
      relation: "Each meeting belongs to a host user",
      foreignKey: "hostId",
    },
  ],
};

module.exports = meetingModel;
