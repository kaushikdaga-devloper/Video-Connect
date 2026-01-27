import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";

// ✅ STYLES: Floating "Zoom-Style" Control Panel
const styles = {
  container: {
    position: "absolute",
    top: "20px",
    right: "20px",
    zIndex: 50, // Above video layer
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    alignItems: "flex-end",
  },
  toast: {
    background: "rgba(20, 20, 20, 0.95)",
    backdropFilter: "blur(10px)",
    border: "1px solid #333",
    borderRadius: "12px",
    padding: "16px",
    width: "320px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
    animation: "slideIn 0.3s ease-out",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
    color: "#fff",
    fontSize: "14px",
    fontWeight: "600",
  },
  userRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "#333",
    padding: "10px",
    borderRadius: "8px",
    marginBottom: "8px",
  },
  userName: {
    color: "#eee",
    fontWeight: "500",
    fontSize: "14px",
  },
  btnGroup: {
    display: "flex",
    gap: "8px",
  },
  btnAdmit: {
    background: "#0E78F9", // Zoom Blue
    border: "none",
    color: "white",
    padding: "6px 12px",
    borderRadius: "6px",
    fontSize: "12px",
    cursor: "pointer",
    fontWeight: "600",
  },
  btnReject: {
    background: "transparent",
    border: "1px solid #ff4d4f",
    color: "#ff4d4f",
    padding: "6px 12px",
    borderRadius: "6px",
    fontSize: "12px",
    cursor: "pointer",
  },
  badge: {
    background: "#f00",
    color: "white",
    borderRadius: "50%",
    padding: "4px 8px",
    fontSize: "10px",
    position: "absolute",
    top: "-5px",
    right: "-5px",
  }
};

const HostWaitingControl = ({ meetingId }) => {
  const [waitingUsers, setWaitingUsers] = useState([]);
  const [socket, setSocket] = useState(null);
  const [isOpen, setIsOpen] = useState(true); // Toggle panel visibility

  // 1. Initialize Socket & Listen
  useEffect(() => {
    const newSocket = io("http://localhost:8000", { withCredentials: true });
    setSocket(newSocket);

    // Join the specific meeting channel to hear knocks
    newSocket.emit("join_signaling", meetingId);

    // 🔥 LISTENER: Someone Knocked
    newSocket.on("host_notification", (data) => {
      if (data.type === "user_waiting") {
        console.log("Someone is waiting:", data.user);
        // Add to list (avoid duplicates)
        setWaitingUsers((prev) => {
          if (prev.find(u => u.socketId === data.user.socketId)) return prev;
          return [...prev, data.user];
        });
        setIsOpen(true); // Auto-open when someone joins
      }
    });

    return () => newSocket.disconnect();
  }, [meetingId]);

  // 2. Action: Admit User
  const handleAdmit = async (user) => {
    try {
      await fetch(`http://localhost:8000/meeting/${meetingId}/admit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ 
            socketId: user.socketId, 
            userId: user.id, 
            guestName: user.name 
        })
      });
      // Remove from UI immediately
      setWaitingUsers((prev) => prev.filter((u) => u.socketId !== user.socketId));
    } catch (err) {
      alert("Failed to admit user");
    }
  };

  // 3. Action: Reject User
  const handleReject = async (user) => {
    try {
      await fetch(`http://localhost:8000/meeting/${meetingId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ socketId: user.socketId })
      });
      setWaitingUsers((prev) => prev.filter((u) => u.socketId !== user.socketId));
    } catch (err) {
      alert("Failed to reject");
    }
  };

  if (waitingUsers.length === 0) return null; // Hide if nobody waiting

  return (
    <div style={styles.container}>
      {/* Minimized Badge (If closed) */}
      {!isOpen && (
        <button 
          onClick={() => setIsOpen(true)}
          className="btn btn-dark position-relative shadow"
          style={{borderRadius: '50%', width: '50px', height: '50px'}}
        >
          🔔
          <span style={styles.badge}>{waitingUsers.length}</span>
        </button>
      )}

      {/* Expanded Panel */}
      {isOpen && (
        <div style={styles.toast}>
          <div style={styles.header}>
            <span>👤 Waiting Room ({waitingUsers.length})</span>
            <button 
                onClick={() => setIsOpen(false)} 
                style={{background: 'none', border: 'none', color: '#999', cursor: 'pointer'}}
            >
                ✕
            </button>
          </div>
          
          <div style={{maxHeight: '300px', overflowY: 'auto'}}>
            {waitingUsers.map((user) => (
              <div key={user.socketId} style={styles.userRow}>
                <span style={styles.userName}>
                    {user.name || "Guest"}
                </span>
                <div style={styles.btnGroup}>
                  <button 
                    style={styles.btnReject} 
                    onClick={() => handleReject(user)}
                  >
                    Deny
                  </button>
                  <button 
                    style={styles.btnAdmit} 
                    onClick={() => handleAdmit(user)}
                  >
                    Admit
                  </button>
                </div>
              </div>
            ))}
          </div>
          
          {waitingUsers.length > 1 && (
             <div className="mt-2 text-center">
                <small className="text-muted" style={{cursor: 'pointer'}}>Admit All</small>
             </div>
          )}
        </div>
      )}
    </div>
  );
};

export default HostWaitingControl;