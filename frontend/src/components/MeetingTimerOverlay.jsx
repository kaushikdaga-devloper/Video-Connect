import React from 'react'; 
const MeetingTimerOverlay = ({ startedAt, elapsedSeconds, isHost }) => {
  if (!startedAt) return null;

  const maxSeconds = 2 * 60 * 60; // 2 hours
  const remaining = Math.max(maxSeconds - elapsedSeconds, 0);

  const format = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2, "0")}:${m
      .toString()
      .padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 12,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 9999,
        background: "rgba(0,0,0,0.75)",
        color: "#fff",
        padding: "6px 14px",
        borderRadius: "999px",
        fontFamily: "monospace",
        fontSize: "14px",
        display: "flex",
        gap: "12px",
        alignItems: "center",
        boxShadow: "0 2px 10px rgba(0,0,0,0.4)"
      }}
    >
      <span>⏱ {format(elapsedSeconds)}</span>
      <span style={{ opacity: 0.7 }}>|</span>
      <span>⌛ {format(remaining)}</span>
      {isHost && remaining === 0 && (
        <span style={{ color: "#ff6b6b", marginLeft: 8 }}>
          Ending…
        </span>
      )}
    </div>
  );
};
export default MeetingTimerOverlay;