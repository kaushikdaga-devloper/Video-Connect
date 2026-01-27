const mongoose = require("mongoose");

const meetingSchema = new mongoose.Schema(
  {
    meeting_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    meeting_title: {
      type: String,
      required: true,
      trim: true,
    },

    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    meeting_passcode: {
      type: String,
      select: false,
    },

    is_passcode_protected: {
      type: Boolean,
      default: false,
    },

    join_policy: {
      type: String,
      enum: ["open", "waiting_room"],
      default: "open",
    },

    meeting_status: {
      type: String,
      enum: ["scheduled", "ongoing", "ended", "expired", "deleted"],
      default: "scheduled",
    },

    started_at: {
      type: Date,
      default: null,
    },

    ended_at: {
      type: Date,
      default: null,
    },

    duration_seconds: Number,

    max_duration_seconds: {
      type: Number,
      default: 60 * 60*2,
    },

    ended_reason: {
      type: String,
      enum: ["host_ended", "timeout", "error"],
      default: null,
    },

    // 🟡 WAITING ROOM
    waiting_participants: [
  {
    participant_id: String, // uuid
    name: String,
    is_guest: Boolean,
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    joined_at: {
      type: Date,
      default: Date.now,
    },
  },
],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Meeting", meetingSchema);
