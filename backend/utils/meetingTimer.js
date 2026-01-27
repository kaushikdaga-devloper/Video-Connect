
const meetingModel = require("../models/meetingModel");

// Store active timers in memory so we don't lose track
const activeTimers = {}; 

const startMeetingTimer = (io, meeting_id, durationSeconds = 7200) => {
  console.log(`⏱️ Timer started for meeting ${meeting_id}: ${durationSeconds} seconds`);

  // Clear existing timer if any (to prevent duplicates)
  if (activeTimers[meeting_id]) {
    clearTimeout(activeTimers[meeting_id]);
  }

  // Set the "Time Bomb"
  activeTimers[meeting_id] = setTimeout(async () => {
    console.log(`⏰ Time is up for meeting ${meeting_id}. Ending now.`);
    
    try {
      // 1. Update Database
      await meetingModel.findOneAndUpdate(
        { meeting_id },
        { 
          meeting_status: "ended",
          ended_at: new Date(),
          ended_reason: "timeout"
        }
      );

      // 2. Blast "Meeting Ended" event to everyone in the room
      io.to(meeting_id).emit("meeting_ended", {
        message: "The meeting duration (2 hours) has expired."
      });

      // 3. Disconnect all sockets in that room
      const sockets = await io.in(meeting_id).fetchSockets();
      sockets.forEach(socket => socket.disconnect(true));

      // Cleanup
      delete activeTimers[meeting_id];

    } catch (err) {
      console.error("Failed to auto-end meeting:", err);
    }
  }, durationSeconds * 1000);
};

module.exports = { startMeetingTimer };