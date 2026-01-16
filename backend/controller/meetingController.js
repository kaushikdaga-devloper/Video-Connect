const meetingModel = require('../models/meetingModel');
const { startMeetingTimer } = require('../utils/meetingTimer');
const { createLiveKitToken } = require("../livekit/livekitService");

// ===============================
// CREATE MEETING
// ===============================
const createMeeting = async (req, res) => {
  try {
    const {
      meeting_title,
      meeting_passcode,
      join_policy
    } = req.body;

    let meeting_id;
    let exists = true;

    function generateMeetingId() {
      return Math.floor(1000000000 + Math.random() * 9000000000).toString();
    }

    while (exists) {
      meeting_id = generateMeetingId();
      exists = await meetingModel.exists({ meeting_id });
    }

    const newMeeting = new meetingModel({
      meeting_id,
      meeting_title,
      meeting_passcode,
      join_policy: join_policy || 'open',
      host: req.user._id,
      meeting_status: 'scheduled',
      started_at: null,
      ended_at: null
    });

    await newMeeting.save();

    res.status(201).json({
      message: 'Meeting created successfully',
      meeting_id
    });

  } catch (error) {
    res.status(500).json({
      message: 'Error creating meeting',
      error: error.message
    });
  }
};

// ===============================
// JOIN MEETING (VALIDATION ONLY)
// ===============================
const joinMeeting = async (req, res) => {
  const { meeting_id, passcode } = req.body;
  const user = req.user;

  try {
    const meeting = await meetingModel
      .findOne({ meeting_id })
      .select("+meeting_passcode");

    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (["ended", "expired", "deleted"].includes(meeting.meeting_status)) {
      return res.status(410).json({
        message: `Meeting has ${meeting.meeting_status}`,
      });
    }

    const isHost = meeting.host.toString() === user._id.toString();

    // 🔐 PASSCODE CHECK
    if (
      meeting.is_passcode_protected &&
      !isHost &&
      meeting.meeting_passcode !== passcode
    ) {
      return res.status(401).json({ message: "Invalid meeting passcode" });
    }

    // 🟡 WAITING ROOM
    if (meeting.join_policy === "waiting_room" && !isHost) {
      const alreadyWaiting = meeting.waiting_participants.some(
        (p) => p.user.toString() === user._id.toString()
      );

      if (!alreadyWaiting) {
        meeting.waiting_participants.push({ user: user._id });
        await meeting.save();
      }

      return res.status(200).json({
        waiting: true,
        message: "Waiting for host approval",
      });
    }

    // ✅ ALLOWED TO JOIN
    return res.status(200).json({
      allowed: true,
      meeting_status: meeting.meeting_status,
    });
  } catch (err) {
    res.status(500).json({ message: "Join failed" });
  }
};


// ===============================
// MEETING HISTORY
// ===============================
const getMeetingHistory = async (req, res) => {
  try {
    const meetings = await meetingModel
      .find({ host: req.user._id })
      .select(
        'meeting_id meeting_title meeting_status createdAt started_at ended_at duration_seconds ended_reason'
      )
      .sort({ createdAt: -1 });

    res.json(meetings);
  } catch {
    res.status(500).json({ message: 'Failed to fetch meetings' });
  }
};

// ===============================
// START MEETING
// ===============================
const startMeeting = async (req, res) => {
  const { meeting_id } = req.params;

  try {
    const meeting = await meetingModel.findOne({ meeting_id });

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only host can start meeting' });
    }

    if (meeting.meeting_status !== 'scheduled') {
      return res.status(400).json({
        message: `Meeting already ${meeting.meeting_status}`
      });
    }

    meeting.meeting_status = 'ongoing';
    meeting.started_at = new Date();
    meeting.ended_at = null;
    meeting.ended_reason = null;

    await meeting.save();

    // ⏱️ START SERVER TIMER
    const io = req.app.get("io");
    startMeetingTimer(io, meeting_id);

    res.json({ message: 'Meeting started successfully' });

  } catch (error) {
    res.status(500).json({
      message: 'Error starting meeting',
      error: error.message
    });
  }
};

// ===============================
// HOST MEETING DETAILS
// ===============================
const meetingDetails = async (req, res) => {
  const { meeting_id } = req.params;

  try {
    const meeting = await meetingModel
      .findOne({ meeting_id })
      .select('+meeting_passcode');

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({
      meeting_id: meeting.meeting_id,
      meeting_title: meeting.meeting_title,
      meeting_passcode: meeting.meeting_passcode,
      join_policy: meeting.join_policy,
      meeting_status: meeting.meeting_status,
      max_duration_seconds: meeting.max_duration_seconds,
      createdAt: meeting.createdAt
    });

  } catch (error) {
    res.status(500).json({
      message: 'Error fetching meeting details'
    });
  }
};

// ===============================
// DELETE MEETING
// ===============================
const deleteMeeting = async (req, res) => {
  const { meeting_id } = req.params;

  try {
    const meeting = await meetingModel.findOne({ meeting_id });

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    meeting.meeting_status = 'deleted';
    await meeting.save();

    res.json({ message: 'Meeting deleted successfully' });

  } catch {
    res.status(500).json({ message: 'Error deleting meeting' });
  }
};

// ===============================
// PUBLIC JOIN INFO
// ===============================
const meetingJoinInfo = async (req, res) => {
  const { meeting_id } = req.params;

  try {
    const meeting = await meetingModel.findOne({ meeting_id });

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    res.json({
      meeting_id: meeting.meeting_id,
      meeting_title: meeting.meeting_title,
      meeting_status: meeting.meeting_status,
      host: meeting.host,
      join_policy: meeting.join_policy
    });

  } catch {
    res.status(500).json({ message: 'Error fetching meeting info' });
  }
};

// ===============================
// GET LIVEKIT TOKEN
// ===============================
const getLiveKitToken = async (req, res) => {
  const { meeting_id } = req.params;

  try {
    const meeting = await meetingModel.findOne({ meeting_id });

    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.meeting_status !== "ongoing") {
      return res.status(403).json({
        message: "Meeting not started",
      });
    }

    const user = req.user;
    const isHost = meeting.host.toString() === user._id.toString();

    // 🔐 WAITING ROOM CHECK
    if (
      meeting.join_policy === "waiting_room" &&
      !isHost
    ) {
      return res.status(403).json({
        message: "Waiting for host approval",
        waiting: true,
      });
    }

    const token = await createLiveKitToken({
      roomName: meeting_id,
      userId: user._id.toString(),
      userName: user.username,
      isHost,
    }
  );
console.log("========== LIVEKIT TOKEN DEBUG ==========");
console.log("TOKEN VALUE:", token);
console.log("TOKEN TYPE:", typeof token);
console.log("TOKEN LENGTH:", token?.length);
console.log("TOKEN START:", token?.slice?.(0, 30));
console.log("========================================");

    res.json({
      token,
      livekitUrl: process.env.LIVEKIT_URL,
      isHost,
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to generate token",
    });
  }
};


module.exports = {
  createMeeting,
  joinMeeting,
  getMeetingHistory,
  meetingDetails,
  meetingJoinInfo,
  startMeeting,
  deleteMeeting,
  getLiveKitToken
};
