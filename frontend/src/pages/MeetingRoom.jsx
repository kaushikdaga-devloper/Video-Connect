// frontend/src/pages/MeetingRoom.jsx
import React, { useEffect, useState, useRef } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { LiveKitRoom } from "@livekit/components-react";
import "@livekit/components-styles";
import io from "socket.io-client";

import WaitingRoomGuest from "../components/WaitingRoomGuest";
import MeetingRoomContent from "../components/MeetingRoomContent";

const SOCKET_URL = import.meta.env.VITE_API_URL.replace(/\/$/, ""); 
const MEETING_MAX_DURATION_MS = 2 * 60 * 60 * 1000; 

const MeetingRoom = () => {
  const { meeting_id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // --- STORAGE KEYS ---
  const STORAGE_KEY_TOKEN = `meeting_token_${meeting_id}`;
  const STORAGE_KEY_URL = `meeting_url_${meeting_id}`;
  const STORAGE_KEY_PID = `meeting_pid_${meeting_id}`;

  const navState = location.state || {};

  // State
  const [token, setToken] = useState(() =>
    navState.livekitToken || navState.token || localStorage.getItem(STORAGE_KEY_TOKEN)
  );
  const [serverUrl, setServerUrl] = useState(() =>
    navState.livekitUrl || localStorage.getItem(STORAGE_KEY_URL)
  );
  const [participantId, setParticipantId] = useState(() =>
    navState.participantId || localStorage.getItem(STORAGE_KEY_PID)
  );
  const [displayName, setDisplayName] = useState(navState.guestName || "Guest");

  // AUTO-HOST STATE
  const [isHost, setIsHost] = useState(() => navState.isHost || false);

  // Logic Flags
  const [isWaiting, setIsWaiting] = useState(() => Boolean(navState.waiting));
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  // App Data
  const [waitingParticipants, setWaitingParticipants] = useState([]);
  const [activeParticipants, setActiveParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatEnabled, setChatEnabled] = useState(true);
  const [pinnedParticipantId, setPinnedParticipantId] = useState(null);

  // Timer state
  const [startedAt, setStartedAt] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Zoom Controls (Incoming Requests)
  const [canUnmute, setCanUnmute] = useState(true);
  const [remoteMuteRequest, setRemoteMuteRequest] = useState(null);
  const [remoteVideoRequest, setRemoteVideoRequest] = useState(null);
  const [videoStopAllRequest, setVideoStopAllRequest] = useState(null);

  const [socket, setSocket] = useState(null);
  const [connectionState, setConnectionState] = useState("disconnected");
  const [roomError, setRoomError] = useState(null);
  
  const socketRef = useRef(null);
  const joinAttempted = useRef(false);

  // MEETING TIMER REFS
  const meetingAutoEndRef = useRef(null);
  const meetingStartedOnceRef = useRef(false);

  /* ============================================================
     0. If navState said isHost, mark host early
  ============================================================ */
  useEffect(() => {
    if (navState.isHost) {
      setIsHost(true);
      if (navState.participantId) {
        setParticipantId(navState.participantId);
        localStorage.setItem(STORAGE_KEY_PID, navState.participantId);
      }
      if (navState.guestName) setDisplayName(navState.guestName);
      if (navState.startedAt) setStartedAt(navState.startedAt);
    }
  }, []);

  /* ============================================================
     1. DEDICATED HOST VERIFICATION
  ============================================================ */
  useEffect(() => {
    const checkHostStatus = async () => {
      try {
        if (isHost) return;
        const authToken = localStorage.getItem("authToken");
        const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
        const res = await fetch(`${SOCKET_URL}/meeting/${meeting_id}/is-host`, {
          method: "GET",
          headers,
          credentials: "include",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.isHost) {
          setIsHost(true);
          try {
            const meRes = await fetch(`${SOCKET_URL}/me`, { credentials: "include" });
            if (meRes.ok) {
              const meData = await meRes.json();
              const uid = meData.user?._id;
              const uname = meData.user?.username || "Host";
              if (uid) {
                setParticipantId(uid.toString());
                localStorage.setItem(STORAGE_KEY_PID, uid.toString());
              } else {
                const fallback = `host_${Date.now()}`;
                setParticipantId(fallback);
                localStorage.setItem(STORAGE_KEY_PID, fallback);
              }
              setDisplayName(uname);
            }
          } catch {
            const fallback = `host_${Date.now()}`;
            setParticipantId(fallback);
            localStorage.setItem(STORAGE_KEY_PID, fallback);
          }
        }
      } catch {}
    };
    checkHostStatus();
  }, [meeting_id, isHost]);

  /* ============================================================
     2. JOIN LOGIC
  ============================================================ */
  useEffect(() => {
    if (isWaiting) {
      setIsLoading(false);
      return;
    }

    if (token && serverUrl) {
      setIsLoading(false);
      if (navState.startedAt && !startedAt) setStartedAt(navState.startedAt);
      return;
    }

    if (joinAttempted.current) return;
    joinAttempted.current = true;

    const performJoin = async () => {
      try {
        let url, method, body;
        if (navState.passcode !== undefined || navState.guestName) {
          url = `${SOCKET_URL}/meeting/join`;
          method = "POST";
          body = JSON.stringify({
            meeting_id,
            passcode: navState.passcode,
            guestName: navState.guestName,
            socketId: participantId,
          });
        } else {
          url = `${SOCKET_URL}/meeting/${meeting_id}/token?participantId=${participantId || ""}`;
          method = "GET";
        }

        const authToken = localStorage.getItem("authToken");
        const headers = {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        };

        const res = await fetch(url, {
          method,
          headers,
          credentials: "include",
          body: method === "POST" ? body : undefined,
        });
        const data = await res.json();

        if (res.ok) {
          if (data.waiting) {
            setIsWaiting(true);
            setDisplayName(data.guestName || displayName);
            if (data.participantId) {
              setParticipantId(data.participantId);
              localStorage.setItem(STORAGE_KEY_PID, data.participantId);
            }
            setIsLoading(false);
          } else if (data.token) {
            localStorage.setItem(STORAGE_KEY_TOKEN, data.token);
            localStorage.setItem(STORAGE_KEY_URL, data.livekitUrl);
            if (data.participantId) {
              setParticipantId(data.participantId);
              localStorage.setItem(STORAGE_KEY_PID, data.participantId);
            }
            setToken(data.token);
            setServerUrl(data.livekitUrl);
            if (data.isHost) setIsHost(true);
            setIsWaiting(false);
            setIsLoading(false);
          }
        } else {
          if (!isWaiting) {
            if (method === "GET") navigate(`/meeting/join?meetingId=${meeting_id}`);
            else setErrorMsg(data.message || "Failed to join");
            setIsLoading(false);
          }
        }
      } catch {
        setErrorMsg("Connection Failed.");
        setIsLoading(false);
      }
    };
    performJoin();
  }, [meeting_id, participantId, token, serverUrl, navigate, navState, isWaiting, startedAt]);

  /* ============================================================
     3. SOCKET CONNECTION & EVENT LISTENING
  ============================================================ */
  useEffect(() => {
    // Only connect if we have an ID and aren't already connected
    if (!participantId && !isHost) return;
    
    // 🔥 Prevent duplicate connections in StrictMode
    if (socketRef.current?.connected) return;

    console.log("🔌 Initializing Socket Connection...");

    // Force new connection
    const s = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"], 
      reconnection: true,
      reconnectionAttempts: 5,
      query: { 
        participantId: participantId || `host_${Date.now()}`, 
        isHost: isHost.toString() 
      },
    });
    
    socketRef.current = s;

    s.on("connect", () => {
      console.log("✅ Socket Connected! ID:", s.id);
      setConnectionState("connected");
      s.emit("join_signaling", {
        meeting_id,
        participantId: participantId || null,
        name: displayName,
        isHost,
        userId: participantId || null,
      });
    });

    s.on("connect_error", (err) => {
      console.error("❌ Socket Connection Error:", err.message);
      setConnectionState("error");
    });

    s.on("meeting_ended", () => {
      localStorage.removeItem(STORAGE_KEY_TOKEN);
      localStorage.removeItem(STORAGE_KEY_PID);
      navigate("/dashboard");
    });

    s.on("meeting_started", ({ startedAt: serverStartedAt }) => {
      const sat = serverStartedAt || new Date().toISOString();
      setStartedAt(sat);
      setElapsedSeconds(Math.floor((Date.now() - new Date(sat).getTime()) / 1000));
    });

    s.on("chat_message", (msg) => {
      const myId = isHost ? "host" : participantId;
      if (msg.senderId !== myId) setMessages((p) => [...p, msg]);
    });
    s.on("chat_disabled", ({ disabled }) => setChatEnabled(!disabled));

    s.on("participant_joined", (u) =>
      setActiveParticipants((p) => [...p.filter((x) => x.participantId !== u.participantId), u])
    );
    s.on("participant_left", (id) =>
      setActiveParticipants((p) => p.filter((x) => x.participantId !== id))
    );

    s.on("mute_request", ({ participantId: targetId, mute }) => {
      if (targetId === participantId) {
        setRemoteMuteRequest({ mute, timestamp: Date.now() });
      }
    });

    s.on("video_toggle", ({ participantId: targetId, videoOff }) => {
      if (targetId === participantId) {
        setRemoteVideoRequest({ videoOff, timestamp: Date.now() });
      }
    });

    s.on("mute_all_request", ({ allowUnmute }) => {
      setCanUnmute(allowUnmute);
      if (!isHost) {
        setRemoteMuteRequest({ mute: true, timestamp: Date.now() });
      }
    });

    s.on("video_stop_all_request", () => {
      if (!isHost) {
        setVideoStopAllRequest({ videoOff: true, timestamp: Date.now() });
      }
    });

    s.on("kicked", ({ participantId: targetId }) => {
      if (targetId === participantId) {
        alert("You have been removed from the meeting by the host.");
        localStorage.removeItem(STORAGE_KEY_TOKEN);
        navigate("/");
        window.location.reload();
      }
    });

    if (!isHost) {
      s.on("admission_granted", ({ token: t, livekitUrl: u, participantId: pId }) => {
        if (pId === participantId && t) {
          localStorage.setItem(STORAGE_KEY_TOKEN, t);
          localStorage.setItem(STORAGE_KEY_URL, u);
          setServerUrl(u);
          setToken(t);
          setIsWaiting(false);
        }
      });
    }

    if (isHost) {
      s.on("host_notification", (d) => {
        if (d.type === "user_waiting") {
          const incoming = d.user;
          setWaitingParticipants((prev) => [
            ...prev.filter((p) => p.participant_id !== incoming.participant_id),
            incoming,
          ]);
        }
      });
    }

    setSocket(s);

    return () => {
       // We intentionally do NOT disconnect here to avoid the React StrictMode double-connection issue.
       // The socket will die naturally when the browser tab closes or navigates to a different page.
    };
  }, [participantId, isHost, displayName, meeting_id]);

  /* ============================================================
     4. HOST START MEETING
  ============================================================ */
  useEffect(() => {
    if (!isHost || !socket || meetingStartedOnceRef.current) return;
    
    if (socket.connected) {
        meetingStartedOnceRef.current = true;
        const startMeeting = async () => {
          try {
            await fetch(`${SOCKET_URL}/meeting/${meeting_id}/start`, {
              method: "POST",
              credentials: "include",
            });
          } catch {}
        };
        startMeeting();
    }
  }, [isHost, socket, meeting_id, connectionState]);

  /* ============================================================
     HELPERS & RENDER
  ============================================================ */
  const getHeaders = () => {
    const t = localStorage.getItem("authToken");
    return { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) };
  };

  const fetchWaitingList = async () => {
    try {
      const res = await fetch(`${SOCKET_URL}/meeting/${meeting_id}/waiting`, {
        headers: getHeaders(),
        credentials: "include",
      });
      if (res.ok) {
        const d = await res.json();
        setWaitingParticipants(d.waitingParticipants || []);
      }
    } catch {}
  };

  const handleAdmit = async (pId, name) => {
    setWaitingParticipants((p) => p.filter((x) => x.participant_id !== pId));
    await fetch(`${SOCKET_URL}/meeting/${meeting_id}/admit`, {
      method: "POST",
      headers: getHeaders(),
      credentials: "include",
      body: JSON.stringify({ participant_id: pId, name }),
    });
  };

  const handleReject = async (pId) => {
    setWaitingParticipants((p) => p.filter((x) => x.participant_id !== pId));
    await fetch(`${SOCKET_URL}/meeting/${meeting_id}/reject`, {
      method: "POST",
      headers: getHeaders(),
      credentials: "include",
      body: JSON.stringify({ participant_id: pId }),
    });
  };

  const handleEndMeeting = async () => {
    socket?.emit("end_meeting", { meeting_id }); // 🔥 Notify server to clear host
    await fetch(`${SOCKET_URL}/meeting/${meeting_id}/end`, {
      method: "POST",
      headers: getHeaders(),
      credentials: "include",
    });
    localStorage.removeItem(STORAGE_KEY_TOKEN);
    localStorage.removeItem(STORAGE_KEY_PID);
    navigate("/dashboard");
  };

  const handleSendMessage = (text) => {
    const msg = {
      id: Date.now().toString(),
      sender: displayName,
      senderId: isHost ? "host" : participantId,
      content: text,
      isHost,
      timestamp: new Date().toISOString(),
    };
    setMessages((p) => [...p, msg]);
    socket?.emit("chat_message", { meeting_id, message: msg });
  };

  const handleKickParticipant = (pId) => {
    socket?.emit("kick_participant", { meeting_id, participantId: pId });
  };
  const handleMuteParticipant = (pId, mute) => {
    socket?.emit("mute_participant", { meeting_id, participantId: pId, mute });
  };
  const handleStopVideoParticipant = (pId) => {
    socket?.emit("toggle_video", { meeting_id, participantId: pId, videoOff: true });
  };
  const handleMuteAll = (allow) => {
    socket?.emit("mute_all", { meeting_id, allowUnmute: allow });
  };
  const handleStopVideoAll = () => {
    socket?.emit("stop_video_all", { meeting_id });
  };
  const handlePinParticipant = (participantId) => {
    setPinnedParticipantId(participantId === pinnedParticipantId ? null : participantId);
  };

  if (isLoading) return <div className="text-center p-5">Loading...</div>;
  if (errorMsg) return <div className="text-center p-5 text-danger">{errorMsg}</div>;
  if (!isHost && isWaiting) return <WaitingRoomGuest meetingId={meeting_id} displayName={displayName} onCancel={() => navigate("/")} />;
  if (!token || !serverUrl) return null;

  return (
    <div className="meeting-room-container">
      <LiveKitRoom
        token={token}
        serverUrl={serverUrl}
        connect={true}
        audio={true}
        video={true}
        className="h-100"
        onDisconnected={() => navigate(isHost ? "/dashboard" : "/")}
        onConnected={() => setConnectionState("connected")}
        onError={(err) => setRoomError(err.message)}
      >
        <MeetingRoomContent
          socket={socket}
          meetingId={meeting_id}
          isHost={isHost}
          displayName={displayName}
          waitingParticipants={waitingParticipants}
          activeParticipants={activeParticipants}
          messages={messages}
          chatEnabled={chatEnabled}
          onAdmitGuest={handleAdmit}
          onRejectGuest={handleReject}
          onKickParticipant={handleKickParticipant}
          onMuteParticipant={handleMuteParticipant}
          onStopVideoParticipant={handleStopVideoParticipant}
          onMuteAll={handleMuteAll}
          onStopVideoAll={handleStopVideoAll}
          onEndMeeting={handleEndMeeting}
          onSendMessage={handleSendMessage}
          onToggleChat={(e) => {
            setChatEnabled(e);
            socket?.emit("chat_disabled", { meeting_id, disabled: !e });
          }}
          onRefreshWaitingList={() => isHost && fetchWaitingList()}
          onLeave={() => (isHost ? handleEndMeeting() : navigate("/"))}
          onPinParticipant={handlePinParticipant}
          canUnmute={canUnmute}
          remoteMuteRequest={remoteMuteRequest}
          remoteVideoRequest={remoteVideoRequest}
          videoStopAllRequest={videoStopAllRequest}
          connectionState={connectionState}
          roomError={roomError}
          startedAt={startedAt}
          elapsedSeconds={elapsedSeconds}
        />
      </LiveKitRoom>
    </div>
  );
};

export default MeetingRoom;