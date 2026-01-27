const express = require('express');
const router = express.Router();

const { registerUser, loginUser, logoutUser, getMe } = require('../controller/authController');
const {
  createMeeting,
  joinMeeting,
  getMeetingHistory,
  meetingDetails,
  meetingJoinInfo,
  startMeeting,
  deleteMeeting,
  getLiveKitToken,
  getToken,
  admitParticipant,
  rejectParticipant,
  kickParticipant,
  getWaitingParticipants,
  getActiveParticipants,
  verifyHostStatus,
  endMeeting
} = require('../controller/meetingController');

const authMiddleware = require('../middleware/authMiddleware');

// ================= USER =================
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.get('/me', authMiddleware, getMe);

// ================= PUBLIC =================
router.post('/meeting/join', joinMeeting);
router.get('/meeting/:meeting_id/token', getToken);
router.get('/meeting/:meeting_id/join-info', meetingJoinInfo);

// ================= HOST =================
router.post('/meeting/create', authMiddleware, createMeeting);
router.get('/meeting/history', authMiddleware, getMeetingHistory);
router.get('/meeting/:meeting_id/status', authMiddleware, meetingDetails);
router.post('/meeting/:meeting_id/start', authMiddleware, startMeeting);
router.post('/meeting/:meeting_id/end', authMiddleware, endMeeting);
router.delete('/meeting/:meeting_id', authMiddleware, deleteMeeting);

router.get('/meeting/:meeting_id/livekit-token', authMiddleware, getLiveKitToken);
router.get('/meeting/:meeting_id/is-host', authMiddleware, verifyHostStatus);
router.get('/meeting/:meeting_id/participants', authMiddleware, getActiveParticipants);

// ================= WAITING ROOM =================
router.get('/meeting/:meeting_id/waiting', authMiddleware, getWaitingParticipants);
router.post('/meeting/:meeting_id/admit', authMiddleware, admitParticipant);
router.post('/meeting/:meeting_id/reject', authMiddleware, rejectParticipant);
router.post('/meeting/:meeting_id/kick', authMiddleware, kickParticipant);

module.exports = router;
