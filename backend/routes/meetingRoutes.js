const express = require("express");
const router = express.Router();

const {
  createMeeting,
  recreateMeeting,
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
  verifyHostStatus,
} = require("../controller/meetingController");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/meeting/create", authMiddleware, createMeeting);
router.post("/meeting/:meeting_id/recreate", authMiddleware, recreateMeeting);
router.post("/meeting/join", joinMeeting);
router.get("/meeting/:meeting_id/join-info", meetingJoinInfo);
router.get("/meeting/:meeting_id/token", getToken);
router.get("/meeting/:meeting_id/history", authMiddleware, getMeetingHistory);
router.get("/meeting/history", authMiddleware, getMeetingHistory);
router.get("/meeting/:meeting_id/status", authMiddleware, meetingDetails);
router.post("/meeting/:meeting_id/start", authMiddleware, startMeeting);
router.post("/meeting/:meeting_id/end", authMiddleware, endMeeting);
router.delete("/meeting/:meeting_id", authMiddleware, deleteMeeting);
router.get("/meeting/:meeting_id/livekit-token", authMiddleware, getLiveKitToken);
router.get("/meeting/:meeting_id/is-host", authMiddleware, verifyHostStatus);
router.get("/meeting/:meeting_id/participants", authMiddleware, getActiveParticipants);
router.get("/meeting/:meeting_id/waiting", authMiddleware, getWaitingParticipants);
router.post("/meeting/:meeting_id/admit", authMiddleware, admitParticipant);
router.post("/meeting/:meeting_id/reject", authMiddleware, rejectParticipant);
router.post("/meeting/:meeting_id/kick", authMiddleware, kickParticipant);

module.exports = router;
