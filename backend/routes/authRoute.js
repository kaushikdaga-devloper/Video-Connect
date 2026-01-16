const express = require('express');
const router = express.Router();
const { registerUser, loginUser,logoutUser,getMe     } = require('../controller/authController');
const { createMeeting, joinMeeting,getMeetingHistory,meetingDetails,meetingJoinInfo,startMeeting,deleteMeeting,getLiveKitToken} = require('../controller/meetingController');
const authMiddleware = require('../middleware/authMiddleware');

//create the routes

//user routes
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.get('/me', authMiddleware, getMe);



//meeting routes
router.post('/meeting/create', authMiddleware,createMeeting);
router.post('/meeting/join', joinMeeting);
router.get('/meeting/history', authMiddleware, getMeetingHistory);
router.get('/meeting/:meeting_id/status', authMiddleware, meetingDetails);
router.get('/meeting/:meeting_id/join-info', meetingJoinInfo);
router.post(
  '/meeting/:meeting_id/start',
  authMiddleware,
  startMeeting
);
router.delete(
  '/meeting/:meeting_id',
  authMiddleware,
  deleteMeeting
);

router.get(
  "/meeting/:meeting_id/token",
  authMiddleware,
  getLiveKitToken
);




module.exports = router;
