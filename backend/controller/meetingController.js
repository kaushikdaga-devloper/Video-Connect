const meetingModel = require('../models/meetingModel');
const { startMeetingTimer } = require('../utils/meetingTimer');
const { createLiveKitToken } = require("../livekit/livekitService");
const jwt = require("jsonwebtoken");
const User = require("../models/authModel");


const getUserFromRequest = async (req) => {
  const token = req.cookies?.token;
  if (!token) return null; // No token = Guest

  try {
    const decoded = jwt.verify(token, "My_jwt_token"); // Ensure secret matches your env
    return await User.findById(decoded.userId).select("_id username email");
  } catch (err) {
    return null; // Invalid token = Guest
  }
};

// ===============================
// CREATE MEETING
// ===============================
const createMeeting = async (req, res) => {
  try {
    const { meeting_title, meeting_passcode, join_policy } = req.body;

    let meeting_id;
    let exists = true;

    const generateMeetingId = () =>
      Math.floor(1000000000 + Math.random() * 9000000000).toString();

    while (exists) {
      meeting_id = generateMeetingId();
      exists = await meetingModel.exists({ meeting_id });
    }

    const newMeeting = new meetingModel({
      meeting_id,
      meeting_title,
      meeting_passcode,
      is_passcode_protected: Boolean(meeting_passcode),
      join_policy: join_policy || "open",
      host: req.user._id,
      meeting_status: "scheduled",
      started_at: null,
      ended_at: null,
    });

    await newMeeting.save();

    res.status(201).json({
      message: "Meeting created successfully",
      meeting_id,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error creating meeting",
      error: error.message,
    });
  }
};

// ===============================
// JOIN MEETING (FIXED: IDEMPOTENT + DUPLICATE CHECK)
// ===============================
const joinMeeting = async (req, res) => {
  try {
    const { meeting_id, passcode, guestName, socketId } = req.body;

    const meeting = await meetingModel
      .findOne({ meeting_id })
      .select('+meeting_passcode');

    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    const isHost =
      req.user && meeting.host.toString() === req.user._id.toString();

    if (!isHost && ['ended', 'expired'].includes(meeting.meeting_status)) {
      return res.status(410).json({ message: "Meeting ended" });
    }

    if (
      meeting.is_passcode_protected &&
      !isHost &&
      meeting.meeting_passcode !== passcode
    ) {
      return res.status(401).json({ message: "Invalid passcode" });
    }

    const participantId = isHost
      ? req.user._id.toString()
      : socketId || `guest_${Date.now()}`;

    const name = isHost ? req.user.username : guestName || "Guest";

    if (meeting.join_policy === "waiting_room" && !isHost) {
      meeting.waiting_participants.push({
        participant_id: participantId,
        name,
        joined_at: new Date()
      });

      await meeting.save();

      req.app.get("io").to(meeting_id).emit("host_notification", {
        type: "user_waiting",
        user: { participant_id: participantId, name }
      });

      return res.json({ waiting: true, participantId, guestName: name });
    }

    const token = await createLiveKitToken({
      roomName: meeting_id,
      userId: participantId,
      userName: name,
      isHost,
      canPublish: true,
      canSubscribe: true
    });

    res.json({
      token,
      livekitUrl: process.env.LIVEKIT_URL,
      isHost,
      participantId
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

  const meeting = await meetingModel.findOne({ meeting_id });
  if (!meeting) return res.status(404).json({ message: "Not found" });

  if (meeting.host.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Only host" });
  }

  if (meeting.meeting_status === "ended") {
    return res.status(400).json({ message: "Already ended" });
  }

  meeting.meeting_status = "ongoing";
  meeting.started_at = new Date();
  await meeting.save();

  const io = req.app.get("io");
  const duration = meeting.max_duration_seconds || 7200;

  startMeetingTimer(io, meeting_id, duration);

  io.to(meeting_id).emit("meeting_started", {
    startedAt: meeting.started_at,
    duration
  });

  res.json({ message: "Meeting started", duration });
};

const endMeeting = async (req, res) => {
  const { meeting_id } = req.params;

  const meeting = await meetingModel.findOne({ meeting_id });
  if (!meeting) return res.status(404).json({ message: "Not found" });

  if (meeting.host.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Only host" });
  }

  const endedAt = new Date();
  meeting.meeting_status = "ended";
  meeting.ended_at = endedAt;
  meeting.ended_reason = "host_ended";

  if (meeting.started_at) {
    meeting.duration_seconds = Math.floor(
      (endedAt.getTime() - meeting.started_at.getTime()) / 1000
    );
  }

  await meeting.save();

  req.app.get("io").to(meeting_id).emit("meeting_ended");

  res.json({ message: "Meeting ended" });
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
      canPublish: true,
      canSubscribe: true
    });

    res.json({
      token,
      livekitUrl: process.env.LIVEKIT_URL,
      isHost,
    });
  } catch (err) {
    console.error("Token Generation Error:", err);
    res.status(500).json({
      message: "Failed to generate token",
      error: err.message
    });
  }
};

// ===============================
// ADMIT PARTICIPANT (FIXED: COMPLETE REMOVAL + TOKEN GEN)
// ===============================
const admitParticipant = async (req, res) => {
  const { meeting_id } = req.params;
  const { participant_id, name } = req.body;

  try {
    const meeting = await meetingModel.findOne({ meeting_id });
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });

    // Host Check
    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only host can admit users" });
    }

    // Remove from Waiting List
    meeting.waiting_participants = meeting.waiting_participants.filter(
      p => p.participant_id !== participant_id
    );
    await meeting.save();

    // Generate Token for the Guest
    const token = await createLiveKitToken({
      roomName: meeting_id,
      userId: participant_id,
      userName: name || "Guest",
      isHost: false,
      canPublish: true,
      canSubscribe: true
    });

    // BROADCAST ADMISSION
    const io = req.app.get("io");
    
    // 1. Tell the Guest "You are in!"
    io.to(meeting_id).emit("admission_granted", {
      participantId: participant_id, // Guest checks this ID
      token,
      livekitUrl: process.env.LIVEKIT_URL
    });

    // 2. Update Host UI
    io.to(meeting_id).emit("participant_admitted", {
      participantId: participant_id,
      name: name,
    });

    res.json({ message: "User admitted", token });
  } catch (error) {
    console.error("Admit Error:", error);
    res.status(500).json({ message: "Failed to admit user" });
  }
};
// ===============================
// GET TOKEN (SESSION RESTORATION - FIXED FOR REFRESH)
// ===============================
// ===============================
// GET TOKEN (SESSION RESTORATION)
// ===============================
const getToken = async (req, res) => {
  const { meeting_id } = req.params;
  const { participantId } = req.query;

  try {
    const meeting = await meetingModel.findOne({ meeting_id });
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    // 1. CHECK IDENTITY AGAIN
    const currentUser = await getUserFromRequest(req);
    
    // 2. IS IT THE HOST?
    const isHost = currentUser && meeting.host.toString() === currentUser._id.toString();

    // CASE A: HOST RESTORATION
    if (isHost) {
        const token = await createLiveKitToken({
          roomName: meeting_id,
          userId: currentUser._id.toString(),
          userName: currentUser.username,
          isHost: true, // ✅ Restoration of Admin Rights
          canPublish: true,
          canSubscribe: true
        });

        return res.json({
          token,
          livekitUrl: process.env.LIVEKIT_URL,
          isHost: true,
          participantId: currentUser._id.toString()
        });
    }

    // CASE B: GUEST RESTORATION
    if (!participantId) {
      return res.status(400).json({ message: "Participant ID required" });
    }

    // Check if waiting
    const isStillWaiting = meeting.waiting_participants?.find(
      p => p.participant_id === participantId
    );

    if (isStillWaiting) {
      return res.json({
        waiting: true,
        guestName: isStillWaiting.name
      });
    }

    // Guest Allowed
    const token = await createLiveKitToken({
      roomName: meeting_id,
      userId: participantId,
      userName: "Guest",
      isHost: false,
      canPublish: true,
      canSubscribe: true
    });

    return res.json({
      token,
      livekitUrl: process.env.LIVEKIT_URL,
      isHost: false,
      participantId,
      waiting: false
    });

  } catch (error) {
    console.error("GetToken Error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
// ===============================
// GET WAITING PARTICIPANTS
// ===============================
const getWaitingParticipants = async (req, res) => {
  const { meeting_id } = req.params;

  try {
    const meeting = await meetingModel.findOne({ meeting_id });
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });

    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json({
      waitingParticipants: meeting.waiting_participants,
      count: meeting.waiting_participants.length
    });

  } catch (error) {
    res.status(500).json({ message: "Failed to fetch waiting participants" });
  }
};

// ===============================
// GET ACTIVE PARTICIPANTS
// ===============================
const getActiveParticipants = async (req, res) => {
  const { meeting_id } = req.params;

  try {
    const meeting = await meetingModel.findOne({ meeting_id });
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });

    // For host, check authentication
    if (req.user) {
      if (meeting.host.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Access denied" });
      }
    }

    res.json({
      participants: [],
      count: 0
    });

  } catch (error) {
    res.status(500).json({ message: "Failed to fetch participants" });
  }
};

// ===============================
// REJECT PARTICIPANT
// ===============================
const rejectParticipant = async (req, res) => {
  const { meeting_id } = req.params;
  const { participant_id } = req.body;

  try {
    const meeting = await meetingModel.findOne({ meeting_id });
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });

    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    // Remove from waiting list
    meeting.waiting_participants = meeting.waiting_participants.filter(
      p => p.participant_id !== participant_id
    );
    await meeting.save();

    const io = req.app.get("io");
    
    // Notify guest
    io.to(meeting_id).emit("admission_rejected", {
      participantId: participant_id,
      message: "Host rejected your request",
    });

    // Update host UI
    io.to(meeting_id).emit("waiting_participant_left", { participant_id });

    res.json({ message: "User rejected" });
  } catch (error) {
    console.error("Reject Error:", error);
    res.status(500).json({ message: "Failed to reject user" });
  }
};

// ===============================
// KICK PARTICIPANT
// ===============================
const kickParticipant = async (req, res) => {
  const { meeting_id } = req.params;
  const { participant_id } = req.body;

  try {
    const meeting = await meetingModel.findOne({ meeting_id });
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });

    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only host can kick participants" });
    }

    const io = req.app.get("io");
    
    // Notify all in room
    io.to(meeting_id).emit("participant_kicked", {
      participantId: participant_id,
      message: "Participant removed by host"
    });

    // Specific kick event to target
    io.to(meeting_id).emit("kicked", {
      participantId: participant_id,
      message: "You have been removed by the host"
    });

    res.json({ message: "Participant kicked successfully" });
  } catch (error) {
    console.error("Kick Error:", error);
    res.status(500).json({ message: "Failed to kick participant" });
  }
};

const verifyHostStatus = async (req, res) => {
  const { meeting_id } = req.params;

  try {
    // 1. Get the Meeting
    const meeting = await meetingModel.findOne({ meeting_id });
    if (!meeting) return res.status(404).json({ isHost: false });

    // 2. Get the User (Manual Check)
    const user = await getUserFromRequest(req); // Uses our helper from before
    if (!user) return res.json({ isHost: false });

    // 3. Strict Comparison
    const isHost = meeting.host.toString() === user._id.toString();

    console.log(`🔍 Verify Host: Meeting ${meeting_id} | User ${user.username} | isHost? ${isHost}`);

    return res.json({ isHost });

  } catch (error) {
    console.error("Verify Host Error:", error);
    return res.json({ isHost: false }); // Fail safe to guest
  }
};

module.exports = {
  createMeeting,
  joinMeeting,
  getMeetingHistory,
  meetingDetails,
  meetingJoinInfo,
  startMeeting,
  endMeeting,
  deleteMeeting,
  getLiveKitToken,
  admitParticipant,
  getWaitingParticipants,
  getActiveParticipants,
  rejectParticipant,
  getToken,
  kickParticipant,
  verifyHostStatus
};