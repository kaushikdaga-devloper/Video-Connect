// frontend/src/pages/MeetingRoom.jsx
import React, { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { LiveKitRoom } from "@livekit/components-react";
import "@livekit/components-styles";
import io from "socket.io-client";

import WaitingRoomGuest from "../components/WaitingRoomGuest";
import MeetingRoomContent from "../components/MeetingRoomContent";

const SOCKET_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");
const MeetingRoom = () => {
  const { meeting_id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // --- STORAGE KEYS ---
  const STORAGE_KEY_TOKEN = `meeting_token_${meeting_id}`;
  const STORAGE_KEY_URL = `meeting_url_${meeting_id}`;
  const STORAGE_KEY_PID = `meeting_pid_${meeting_id}`;
  const STORAGE_KEY_MEETING_TOKEN = `meeting_session_${meeting_id}`;

  const navState = useMemo(() => location.state || {}, [location.state]);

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
  const [meetingToken, setMeetingToken] = useState(() =>
    navState.meetingToken || localStorage.getItem(STORAGE_KEY_MEETING_TOKEN)
  );
  const [displayName, setDisplayName] = useState(navState.guestName || "Guest");

  // AUTO-HOST STATE
  const [isHost, setIsHost] = useState(() => navState.isHost || false);

  // Logic Flags
  const [isWaiting, setIsWaiting] = useState(() => Boolean(navState.waiting));
  const [isLoading, setIsLoading] = useState(() => !navState.waiting);
  const [errorMsg, setErrorMsg] = useState(null);

  // App Data
  const [waitingParticipants, setWaitingParticipants] = useState([]);
  const [activeParticipants, setActiveParticipants] = useState([]);
  const [participantPermissions, setParticipantPermissions] = useState({});
  const [hostParticipantId, setHostParticipantId] = useState(null);
  const [roomSettings, setRoomSettings] = useState({
    allowUnmute: true,
    allowVideo: true,
    allowScreenShareAll: false,
  });
  const [mediaPermissions, setMediaPermissions] = useState({
    audio: true,
    video: true,
    screenShare: false,
  });
  const [messages, setMessages] = useState([]);
  const [chatEnabled, setChatEnabled] = useState(true);
  const [pinnedParticipantId, setPinnedParticipantId] = useState(null);

  // Timer state
  const [startedAt, setStartedAt] = useState(() => navState.startedAt || null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Zoom Controls (Incoming Requests)
  const [canUnmute, setCanUnmute] = useState(true);
  const [remoteMuteRequest, setRemoteMuteRequest] = useState(null);
  const [remoteVideoRequest, setRemoteVideoRequest] = useState(null);
  const [videoStopAllRequest, setVideoStopAllRequest] = useState(null);

  const [socket, setSocket] = useState(null);
  const [connectionState, setConnectionState] = useState("connecting");
  const [roomError, setRoomError] = useState(null);
  
  const socketRef = useRef(null);
  const joinAttempted = useRef(false);

  const meetingStartedOnceRef = useRef(false);

  useEffect(() => () => {
    socketRef.current?.disconnect();
    socketRef.current = null;
  }, []);

  /* ============================================================
     0. Persist host participant identity
  ============================================================ */
  useEffect(() => {
    if (navState.isHost && navState.participantId) {
      localStorage.setItem(STORAGE_KEY_PID, navState.participantId);
    }
  }, [navState.isHost, navState.participantId, STORAGE_KEY_PID]);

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
              const uid = meData.user?.id;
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
          } catch (error) {
            console.error("Unable to load the host profile:", error.message);
            const fallback = `host_${Date.now()}`;
            setParticipantId(fallback);
            localStorage.setItem(STORAGE_KEY_PID, fallback);
          }
        }
      } catch (error) {
        console.error("Unable to verify meeting host status:", error.message);
      }
    };
    checkHostStatus();
  }, [meeting_id, isHost, STORAGE_KEY_PID]);

  /* ============================================================
     2. JOIN LOGIC
  ============================================================ */
  useEffect(() => {
    if (isWaiting) {
      return;
    }

    if (joinAttempted.current) return;
    joinAttempted.current = true;

    const performJoin = async () => {
      try {
        let url, method, body, meetingIdentity;
        if (token && serverUrl) {
          meetingIdentity = meetingToken || localStorage.getItem(STORAGE_KEY_MEETING_TOKEN) || "";
          url = `${SOCKET_URL}/meeting/${meeting_id}/token?participantId=${participantId || ""}`;
          method = "GET";
        } else if (navState.passcode !== undefined || navState.guestName) {
          url = `${SOCKET_URL}/meeting/join`;
          method = "POST";
          body = JSON.stringify({
            meeting_id,
            passcode: navState.passcode,
            guestName: navState.guestName,
            socketId: participantId,
          });
        } else {
          meetingIdentity = meetingToken || localStorage.getItem(STORAGE_KEY_MEETING_TOKEN) || "";
          url = `${SOCKET_URL}/meeting/${meeting_id}/token?participantId=${participantId || ""}`;
          method = "GET";
        }

        const authToken = localStorage.getItem("authToken");
        const headers = {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          ...(meetingIdentity ? { "X-Meeting-Token": meetingIdentity } : {}),
        };

        const res = await fetch(url, {
          method,
          headers,
          credentials: "include",
          body: method === "POST" ? body : undefined,
        });
        const data = await res.json();

        if (res.ok) {
          if (data.meetingToken) {
            localStorage.setItem(STORAGE_KEY_MEETING_TOKEN, data.meetingToken);
            setMeetingToken(data.meetingToken);
          }

          if (data.waiting) {
            setIsWaiting(true);
            setDisplayName((currentName) => data.guestName || currentName);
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
            if (res.status === 410) {
              localStorage.removeItem(STORAGE_KEY_TOKEN);
              localStorage.removeItem(STORAGE_KEY_URL);
              localStorage.removeItem(STORAGE_KEY_MEETING_TOKEN);
              setErrorMsg(data.message || "You are no longer allowed to join this meeting.");
            } else if (method === "GET") {
              navigate(`/meeting/join?meetingId=${meeting_id}`);
            } else {
              setErrorMsg(data.message || "Failed to join");
            }
            setIsLoading(false);
          }
        }
      } catch {
        setErrorMsg("Connection Failed.");
        setIsLoading(false);
      }
    };
    performJoin();
  }, [
    meeting_id,
    participantId,
    token,
    serverUrl,
    navigate,
    navState,
    isWaiting,
    startedAt,
    meetingToken,
    STORAGE_KEY_MEETING_TOKEN,
    STORAGE_KEY_PID,
    STORAGE_KEY_TOKEN,
    STORAGE_KEY_URL,
  ]);

  const applyAdmission = useCallback((data) => {
    if (!data?.token || !data.livekitUrl) return false;

    localStorage.setItem(STORAGE_KEY_TOKEN, data.token);
    localStorage.setItem(STORAGE_KEY_URL, data.livekitUrl);
    if (data.meetingToken) {
      localStorage.setItem(STORAGE_KEY_MEETING_TOKEN, data.meetingToken);
      setMeetingToken(data.meetingToken);
      if (socketRef.current) {
        socketRef.current.auth = { meetingToken: data.meetingToken };
        socketRef.current.emit("join_signaling", {
          meeting_id,
          meetingToken: data.meetingToken,
        });
      }
    }

    setToken(data.token);
    setServerUrl(data.livekitUrl);
    setIsLoading(false);
    setIsWaiting(false);
    setRoomError(null);
    return true;
  }, [meeting_id, STORAGE_KEY_MEETING_TOKEN, STORAGE_KEY_TOKEN, STORAGE_KEY_URL]);

  // Recover if a Socket.IO admission event is missed during a reconnect.
  useEffect(() => {
    if (!isWaiting || !participantId || !meetingToken) return undefined;

    let cancelled = false;
    let checking = false;
    const checkAdmission = async () => {
      if (checking) return;
      checking = true;
      try {
        const response = await fetch(
          `${SOCKET_URL}/meeting/${meeting_id}/token?participantId=${encodeURIComponent(participantId)}`,
          { headers: { "X-Meeting-Token": meetingToken }, credentials: "include" },
        );
        const data = await response.json();
        if (cancelled || !response.ok || data.waiting || !data.token) return;
        applyAdmission(data);
      } catch {
        // Keep waiting; the next check or Socket.IO can still complete admission.
      } finally {
        checking = false;
      }
    };

    checkAdmission();
    const intervalId = setInterval(checkAdmission, 2000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [applyAdmission, isWaiting, meeting_id, meetingToken, participantId]);

  /* ============================================================
     3. SOCKET CONNECTION & EVENT LISTENING
  ============================================================ */
  useEffect(() => {
    // Only connect if we have an ID and aren't already connected
    if (!meetingToken || (!participantId && !isHost)) return;
    
    if (socketRef.current) return;

    const s = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"], 
      reconnection: true,
      reconnectionAttempts: 5,
      auth: { meetingToken },
    });
    
    socketRef.current = s;

    s.on("connect", () => {
      console.log("✅ Socket Connected! ID:", s.id);
      setSocket(s);
      const currentMeetingToken = localStorage.getItem(STORAGE_KEY_MEETING_TOKEN) || meetingToken;
      s.emit("join_signaling", {
        meeting_id,
        meetingToken: currentMeetingToken,
      });
    });

    s.on("join_error", ({ message }) => {
      console.warn("Meeting signaling join rejected:", message);
    });

    s.on("connect_error", (err) => {
      console.error("❌ Socket Connection Error:", err.message);
    });

    s.on("meeting_ended", () => {
      localStorage.removeItem(STORAGE_KEY_TOKEN);
      localStorage.removeItem(STORAGE_KEY_PID);
      localStorage.removeItem(STORAGE_KEY_MEETING_TOKEN);
      navigate("/dashboard");
    });

    s.on("meeting_started", ({ startedAt: serverStartedAt }) => {
      const sat = serverStartedAt || new Date().toISOString();
      setStartedAt(sat);
      setElapsedSeconds(Math.floor((Date.now() - new Date(sat).getTime()) / 1000));
    });

    s.on("meeting_host", ({ participantId: activeHostId }) => setHostParticipantId(activeHostId));
    s.on("meeting_host_changed", ({ participantId: activeHostId }) => setHostParticipantId(activeHostId));
    s.on("meeting_settings", (settings) => setRoomSettings((current) => ({ ...current, ...settings })));
    s.on("media_permissions", (permissions) => setMediaPermissions(permissions));
    s.on("participant_media_permissions", ({ participantId: targetId, permissions }) => {
      setParticipantPermissions((current) => ({ ...current, [targetId]: permissions }));
    });
    s.on("host_role_changed", ({ role, meetingToken: identityToken }) => {
      if (!identityToken) return;
      localStorage.setItem(STORAGE_KEY_MEETING_TOKEN, identityToken);
      setMeetingToken(identityToken);
      setIsHost(role === "host");
      s.auth = { meetingToken: identityToken };
      s.emit("join_signaling", { meeting_id, meetingToken: identityToken });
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

    s.on("video_stop_all_request", ({ allowed }) => {
      setRoomSettings((current) => ({ ...current, allowVideo: Boolean(allowed) }));
      if (!isHost && !allowed) {
        setVideoStopAllRequest({ videoOff: true, timestamp: Date.now() });
      } else if (allowed) {
        setVideoStopAllRequest(null);
      }
    });

    s.on("kicked", ({ participantId: targetId }) => {
      if (targetId === participantId) {
        alert("You have been removed from the meeting by the host.");
        localStorage.removeItem(STORAGE_KEY_TOKEN);
        localStorage.removeItem(STORAGE_KEY_MEETING_TOKEN);
        navigate("/");
      }
    });

    if (!isHost) {
      s.on("admission_granted", ({ token: t, livekitUrl: u, participantId: pId, meetingToken: identityToken }) => {
        if (String(pId) !== String(participantId)) return;
        const admissionApplied = applyAdmission({
          token: t,
          livekitUrl: u,
          meetingToken: identityToken,
        });
        if (!admissionApplied) console.error("Admission event did not include a usable media token.");
      });
    }

    s.on("host_notification", (d) => {
      if (d.type === "user_waiting") {
        const incoming = d.user;
        setWaitingParticipants((prev) => [
          ...prev.filter((p) => p.participant_id !== incoming.participant_id),
          incoming,
        ]);
      }
    });

  }, [
    applyAdmission,
    participantId,
    isHost,
    meeting_id,
    meetingToken,
    STORAGE_KEY_MEETING_TOKEN,
    STORAGE_KEY_PID,
    STORAGE_KEY_TOKEN,
    navigate,
  ]);

  /* ============================================================
     4. HOST START MEETING
  ============================================================ */
  useEffect(() => {
    if (!isHost || !socket || meetingStartedOnceRef.current) return;
    
    if (socket.connected) {
        meetingStartedOnceRef.current = true;
        const startMeeting = async () => {
          try {
            const authToken = localStorage.getItem("authToken");
            const response = await fetch(`${SOCKET_URL}/meeting/${meeting_id}/start`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
              },
              credentials: "include",
            });
            if (response.ok) {
              const data = await response.json();
              if (data.startedAt) setStartedAt(data.startedAt);
              socket.emit("join_signaling", { meeting_id, meetingToken });
            }
          } catch (error) {
            setRoomError(error.message || "Unable to start the meeting.");
            console.error("Unable to start the meeting:", error.message);
          }
        };
        startMeeting();
    }
  }, [isHost, socket, meeting_id, connectionState, meetingToken]);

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
    } catch (error) {
      console.error("Unable to refresh the waiting room:", error.message);
    }
  };

  useEffect(() => {
    if (!isHost) return;

    const fetchParticipants = async () => {
      try {
        const authToken = localStorage.getItem("authToken");
        const response = await fetch(`${SOCKET_URL}/meeting/${meeting_id}/participants`, {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
          credentials: "include",
        });
        if (!response.ok) return;
        const data = await response.json();
        setActiveParticipants(data.participants || []);
      } catch (error) {
        console.error("Unable to refresh meeting participants:", error.message);
      }
    };

    fetchParticipants();
  }, [isHost, meeting_id]);

  const handleAdmit = async (pId, name) => {
    const response = await fetch(`${SOCKET_URL}/meeting/${meeting_id}/admit`, {
      method: "POST",
      headers: getHeaders(),
      credentials: "include",
      body: JSON.stringify({ participant_id: pId, name }),
    });
    const data = await response.json();
    if (!response.ok) {
      setRoomError(data.message || "Unable to admit this participant. Please try again.");
      await fetchWaitingList();
      return;
    }
    setWaitingParticipants((p) => p.filter((x) => x.participant_id !== pId));
    setRoomError(null);
  };

  const handleReject = async (pId) => {
    const response = await fetch(`${SOCKET_URL}/meeting/${meeting_id}/reject`, {
      method: "POST",
      headers: getHeaders(),
      credentials: "include",
      body: JSON.stringify({ participant_id: pId }),
    });
    const data = await response.json();
    if (!response.ok) {
      setRoomError(data.message || "Unable to remove this participant from the waiting room.");
      await fetchWaitingList();
      return;
    }
    setWaitingParticipants((p) => p.filter((x) => x.participant_id !== pId));
    setRoomError(null);
  };

  const handleEndMeeting = async () => {
    await fetch(`${SOCKET_URL}/meeting/${meeting_id}/end`, {
      method: "POST",
      headers: getHeaders(),
      credentials: "include",
    });
    localStorage.removeItem(STORAGE_KEY_TOKEN);
    localStorage.removeItem(STORAGE_KEY_PID);
    localStorage.removeItem(STORAGE_KEY_MEETING_TOKEN);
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
  const handleToggleVideoAll = (allowed) => {
    socket?.emit("video_permissions_all", { meeting_id, allowed });
  };
  const handleToggleScreenShareAll = (allowed) => {
    socket?.emit("screen_share_all", { meeting_id, allowed });
  };
  const handleToggleParticipantScreenShare = (targetId, allowed) => {
    socket?.emit("screen_share_participant", {
      meeting_id,
      participantId: targetId,
      allowed,
    });
  };
  const handleAssignHost = (targetId) => {
    socket?.emit("assign_host", { meeting_id, participantId: targetId });
  };
  const handlePinParticipant = (participantId) => {
    setPinnedParticipantId(participantId === pinnedParticipantId ? null : participantId);
  };

  if (isLoading) {
    return (
      <main className="meeting-state" role="status" aria-live="polite">
        <span className="connection-spinner" />
        <h1>Preparing your meeting</h1>
        <p>Checking your access and connecting to the room.</p>
      </main>
    );
  }
  if (errorMsg) {
    return (
      <main className="meeting-state" role="alert">
        <h1>Unable to join this meeting</h1>
        <p>{errorMsg}</p>
        <button type="button" onClick={() => navigate(`/meeting/join?meetingId=${meeting_id}`)}>
          Back to meeting entry
        </button>
      </main>
    );
  }
  if (!isHost && isWaiting) return <WaitingRoomGuest meetingId={meeting_id} displayName={displayName} onCancel={() => navigate("/")} />;
  if (!token || !serverUrl) {
    return (
      <main className="meeting-state" role="status">
        <h1>Meeting connection unavailable</h1>
        <p>Return to the join page and verify your meeting details.</p>
        <button type="button" onClick={() => navigate(`/meeting/join?meetingId=${meeting_id}`)}>
          Back to meeting entry
        </button>
      </main>
    );
  }

  return (
    <div className="meeting-room-container">
      <LiveKitRoom
        token={token}
        serverUrl={serverUrl}
        connect={true}
        audio={true}
        video={true}
        options={{ adaptiveStream: true, dynacast: true }}
        className="h-100"
        onDisconnected={() => {
          setConnectionState("error");
          setRoomError("Media connection ended. Reconnect to return to the meeting.");
        }}
        onConnected={() => {
          setConnectionState("connected");
          setRoomError(null);
        }}
        onError={(err) => setRoomError(err.message)}
      >
        <MeetingRoomContent
          socket={socket}
          meetingId={meeting_id}
          isHost={isHost}
          displayName={displayName}
          waitingParticipants={waitingParticipants}
          activeParticipants={activeParticipants}
          participantPermissions={participantPermissions}
          hostParticipantId={hostParticipantId}
          roomSettings={roomSettings}
          mediaPermissions={mediaPermissions}
          messages={messages}
          chatEnabled={chatEnabled}
          onAdmitGuest={handleAdmit}
          onRejectGuest={handleReject}
          onKickParticipant={handleKickParticipant}
          onMuteParticipant={handleMuteParticipant}
          onStopVideoParticipant={handleStopVideoParticipant}
          onMuteAll={handleMuteAll}
          onStopVideoAll={handleStopVideoAll}
          onToggleVideoAll={handleToggleVideoAll}
          onToggleScreenShareAll={handleToggleScreenShareAll}
          onToggleParticipantScreenShare={handleToggleParticipantScreenShare}
          onAssignHost={handleAssignHost}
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
          serverUrl={serverUrl}
          token={token}
          startedAt={startedAt}
          elapsedSeconds={elapsedSeconds}
        />
      </LiveKitRoom>
    </div>
  );
};

export default MeetingRoom;
