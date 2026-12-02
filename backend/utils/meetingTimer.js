const { prisma } = require("../lib/prisma");
const { clearMeetingRuntime, getMeetingRuntime } = require("../lib/meetingRuntime");

const activeTimers = {};

const startMeetingTimer = (io, meeting_id, durationSeconds = 7200) => {
  console.log(`⏱️ Timer started for meeting ${meeting_id}: ${durationSeconds} seconds`);

  if (activeTimers[meeting_id]) {
    clearTimeout(activeTimers[meeting_id]);
  }

  activeTimers[meeting_id] = setTimeout(async () => {
    console.log(`⏰ Time is up for meeting ${meeting_id}. Ending now.`);

    try {
      const runtime = await getMeetingRuntime(meeting_id);
      const endedAt = new Date();
      const startedAt = runtime?.startedAt ? new Date(runtime.startedAt) : null;

      await prisma.meeting.update({
        where: { meeting_id },
        data: {
          meeting_status: "ended",
          ended_at: endedAt,
          ended_reason: "timeout",
          duration_seconds: startedAt ? Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000) : durationSeconds,
          participant_count: runtime?.participantCount ?? 0,
          peak_participant_count: runtime?.peakParticipantCount ?? 0,
        },
      });

      io.to(meeting_id).emit("meeting_ended", {
        message: "The meeting duration has expired.",
      });

      const sockets = await io.in(meeting_id).fetchSockets();
      sockets.forEach((socket) => socket.disconnect(true));

      await clearMeetingRuntime(meeting_id);
    } catch (error) {
      console.error("Failed to auto-end meeting:", error);
    } finally {
      delete activeTimers[meeting_id];
    }
  }, durationSeconds * 1000);
};

const stopMeetingTimer = (meeting_id) => {
  if (!activeTimers[meeting_id]) return false;
  clearTimeout(activeTimers[meeting_id]);
  delete activeTimers[meeting_id];
  return true;
};

module.exports = { startMeetingTimer, stopMeetingTimer };