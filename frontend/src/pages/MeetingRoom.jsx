import {
  LiveKitRoom,
  VideoConference,
} from "@livekit/components-react";

import "@livekit/components-styles";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";

const API_URL = "http://localhost:8000";

const MeetingRoom = () => {
  const { meeting_id } = useParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(null);
  const [livekitUrl, setLivekitUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [intentionalExit, setIntentionalExit] = useState(false);

  /* ===============================
     FETCH LIVEKIT TOKEN
  =============================== */
  useEffect(() => {
    let cancelled = false;

    const fetchToken = async () => {
      try {
        const res = await fetch(
          `${API_URL}/meeting/${meeting_id}/token`,
          { credentials: "include" }
        );

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.message || "Access denied");
        }

        const data = await res.json();
        if (cancelled) return;

        setToken(data.token);
        setLivekitUrl(data.livekitUrl);
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchToken();

    return () => {
      cancelled = true;
    };
  }, [meeting_id]);

  /* ===============================
     LEAVE MEETING (INTENTIONAL)
  =============================== */
  const handleLeaveMeeting = useCallback(() => {
    setIntentionalExit(true);
    navigate("/dashboard");
  }, [navigate]);

  /* ===============================
     UI STATES
  =============================== */
  if (loading || !token || !livekitUrl) {
    return (
      <div className="vh-100 d-flex justify-content-center align-items-center bg-dark text-white">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="vh-100 d-flex flex-column justify-content-center align-items-center bg-dark text-white">
        <h4 className="mb-3">{error}</h4>
        <button
          className="btn btn-danger"
          onClick={() => navigate("/dashboard")}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  /* ===============================
     LIVEKIT ROOM
  =============================== */
  return (
    <div style={{ height: "100vh", width: "100vw" }}>
      <LiveKitRoom
        video
        audio
        token={token}
        serverUrl={livekitUrl}
        connectOptions={{ autoSubscribe: true }}
        style={{ height: "100%" }}
        onDisconnected={() => {
          // ❗ Only exit if user explicitly left
          if (intentionalExit) {
            navigate("/dashboard");
          }
        }}
      >
        {/* Custom Leave Button (Zoom-style) */}
        <div className="position-fixed top-0 end-0 p-3 z-3">
          <button
            className="btn btn-danger rounded-pill px-4"
            onClick={handleLeaveMeeting}
          >
            Leave Meeting
          </button>
        </div>

        <VideoConference />
      </LiveKitRoom>
    </div>
  );
};

export default MeetingRoom;
