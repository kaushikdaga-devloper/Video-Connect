const express = require("express");
require("dotenv").config();
const cors = require("cors");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

/* ===============================
   CORS CONFIGURATION (CRITICAL FIX)
================================ */
const corsOptions = {
  origin: true, // Dynamically allow the request origin
  credentials: true, // Allow Cookies to be sent
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  // 🔥 MOBILE FIX: Explicitly allow the Authorization header
  allowedHeaders: ["Content-Type", "Authorization"] 
};

// Apply CORS middleware
app.use(cors(corsOptions));

// Explicitly handle preflight requests for all routes
app.options('*', cors(corsOptions));

app.use(express.json());
app.use(cookieParser());

/* ===============================
   SOCKET.IO SETUP
================================ */
const io = new Server(server, {
  cors: corsOptions
});

app.set("io", io);

// Store meeting hosts for quick validation
const meetingHosts = new Map();

io.on("connection", (socket) => {
  console.log("⚡ Socket connected:", socket.id);

  /* 1. JOIN SIGNALING CHANNEL WITH METADATA */
  socket.on("join_signaling", (data) => {
    const { meeting_id, participantId, name, isHost, userId } = data;

    if (meeting_id) {
      socket.join(meeting_id);
      socket.meeting_id = meeting_id;
      socket.participantId = participantId;
      socket.userId = userId;
      socket.isHost = isHost;
      socket.name = name;

      // 🔥 FIX: Always update the host mapping on new connection
      if (isHost && userId) {
        console.log(`👑 Host Registered for ${meeting_id}: ${userId}`);
        meetingHosts.set(meeting_id, userId);
      }

      console.log(`🔗 Socket ${socket.id} (${name}) joined room: ${meeting_id} [Host: ${isHost}]`);
    } else {
      console.error("❌ Join signaling failed: No meeting_id provided");
    }
  });

  /* 2. CHAT MESSAGING */
  socket.on("chat_message", ({ meeting_id, message }) => {
    io.to(meeting_id).emit("chat_message", message);
  });

  /* 3. HOST CONTROLS (With Validation) */
  const verifyHost = (socket, meeting_id) => {
    // 1. Check if socket claims to be host
    if (!socket.isHost) {
        console.log(`⚠️ Denied: Socket ${socket.id} is not marked as host.`);
        return false;
    }
    
    // 2. Check against stored host ID
    const storedHostId = meetingHosts.get(meeting_id);
    
    if (storedHostId && storedHostId === socket.userId) {
      return true;
    }
    
    console.log(`🔍 Host Verify Failed: Socket User [${socket.userId}] vs Stored [${storedHostId}]`);
    return false;
  };

  // Mute Individual Participant
  socket.on("mute_participant", ({ meeting_id, participantId, mute }) => {
    if (verifyHost(socket, meeting_id)) {
      io.to(meeting_id).emit("mute_request", {
        participantId,
        mute,
        timestamp: Date.now()
      });
      console.log(`🔇 Host muted participant ${participantId} in ${meeting_id}`);
    }
  });

  // Stop Video for Individual Participant
  socket.on("toggle_video", ({ meeting_id, participantId, videoOff }) => {
    if (verifyHost(socket, meeting_id)) {
      io.to(meeting_id).emit("video_toggle", {
        participantId,
        videoOff,
        timestamp: Date.now()
      });
      console.log(`📷 Host toggled video for ${participantId} in ${meeting_id}`);
    }
  });

  // MUTE ALL
  socket.on("mute_all", ({ meeting_id, allowUnmute }) => {
    if (verifyHost(socket, meeting_id)) {
      io.to(meeting_id).emit("mute_all_request", {
        allowUnmute,
        timestamp: Date.now()
      });
      console.log(`🔇 Host muted all in ${meeting_id}`);
    }
  });

  // STOP VIDEO ALL
  socket.on("stop_video_all", ({ meeting_id }) => {
    if (verifyHost(socket, meeting_id)) {
      io.to(meeting_id).emit("video_stop_all_request", {
        timestamp: Date.now()
      });
      console.log(`📷 Host stopped all video in ${meeting_id}`);
    }
  });

  // Kick Participant
  socket.on("kick_participant", ({ meeting_id, participantId }) => {
    if (verifyHost(socket, meeting_id)) {
      console.log(`🚫 Kick requested for ${participantId} in ${meeting_id}`);
      
      io.to(meeting_id).emit("kicked", {
        participantId,
        message: "You have been removed from the meeting by the host."
      });

      io.to(meeting_id).emit("participant_kicked", {
        participantId,
        name: socket.name || "Participant"
      });
    }
  });

  // Disable/Enable Chat
  socket.on("chat_disabled", ({ meeting_id, disabled }) => {
    if (verifyHost(socket, meeting_id)) {
      io.to(meeting_id).emit("chat_disabled", { disabled });
      console.log(`💬 Host ${disabled ? 'disabled' : 'enabled'} chat in ${meeting_id}`);
    }
  });

  /* 4. WAITING ROOM EVENTS */
  socket.on("waiting_participant_left", ({ meeting_id, participant_id }) => {
    io.to(meeting_id).emit("waiting_participant_left", { participant_id });
  });

  /* 5. END MEETING (Cleanup) */
  socket.on("end_meeting", ({ meeting_id }) => {
      if (verifyHost(socket, meeting_id)) {
          console.log(`🛑 Meeting Ended by Host: ${meeting_id}`);
          meetingHosts.delete(meeting_id); 
          io.to(meeting_id).emit("meeting_ended");
      }
  });

  /* 6. DISCONNECT HANDLING */
  socket.on("disconnect", () => {
    console.log("❌ Socket disconnected:", socket.id);
    
    if (socket.meeting_id) {
      io.to(socket.meeting_id).emit("participant_left", socket.participantId);
    }
  });

  socket.on("error", (error) => {
    console.error("Socket error:", error);
  });
});

/* ===============================
   DATABASE & SERVER START
================================ */
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => {
    console.error("❌ MongoDB error:", err);
    process.exit(1);
  });

/* ===============================
   ROUTES
================================ */
try {
    // 1. Auth Routes
    app.use(require("./routes/authRoute")); 
    
    // 2. Meeting Routes (Uncommented and Active)
    // Make sure your Meeting Routes file is named 'meetingRoute.js' inside 'routes' folder
    app.use("/meeting", require("./routes/meetingRoute")); 
} catch (e) {
    console.warn("⚠️ Warning: Routes failed to load.", e.message);
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 8000;
server.listen(PORT, () => {
  console.log(`🚀 Backend running on port ${PORT}`);
  console.log(`🔌 Socket.io ready for connections`);
});