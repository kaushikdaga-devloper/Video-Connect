import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

const API_URL = "http://localhost:8000";

const MeetingStatusPage = () => {
  const { meeting_id } = useParams();
  const navigate = useNavigate();

  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  /* ===============================
     FETCH MEETING STATUS
  =============================== */
  useEffect(() => {
    let cancelled = false;

    const fetchStatus = async () => {
      try {
        const res = await fetch(
          `${API_URL}/meeting/${meeting_id}/status`,
          { credentials: "include" }
        );

        if (!res.ok) {
          throw new Error("Failed to fetch meeting status");
        }

        const data = await res.json();
        if (cancelled) return;

        setMeeting(data);

        // ✅ Auto-join if already started
        if (data.meeting_status === "ongoing") {
          navigate(`/meeting/${meeting_id}`);
        }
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

    fetchStatus();

    return () => {
      cancelled = true;
    };
  }, [meeting_id, navigate]);

  /* ===============================
     START MEETING (HOST)
  =============================== */
  const startMeeting = async () => {
    setStarting(true);
    try {
      const res = await fetch(
        `${API_URL}/meeting/${meeting_id}/start`,
        {
          method: "POST",
          credentials: "include",
        }
      );

      if (!res.ok) {
        throw new Error("Failed to start meeting");
      }

      navigate(`/meeting/${meeting_id}`);
    } catch (err) {
      alert(err.message);
    } finally {
      setStarting(false);
    }
  };

  /* ===============================
     UI STATES
  =============================== */
  if (loading) {
    return (
      <div className="vh-100 d-flex justify-content-center align-items-center">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="vh-100 d-flex flex-column justify-content-center align-items-center">
        <h4 className="text-danger mb-3">{error}</h4>
        <button
          className="btn btn-secondary"
          onClick={() => navigate("/dashboard")}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  /* ===============================
     MAIN UI
  =============================== */
  return (
    <div className="container-fluid vh-100 d-flex justify-content-center align-items-center bg-light">
      <div
        className="card shadow-lg border-0 p-5 text-center"
        style={{ maxWidth: "480px", width: "100%" }}
      >
        <h2 className="fw-bold mb-2">
          {meeting.meeting_title || "Video Meeting"}
        </h2>

        <p className="text-muted mb-4">
          Meeting ID: <strong>{meeting_id}</strong>
        </p>

        {/* STATUS */}
        <div className="mb-4">
          <span className="badge bg-warning text-dark px-3 py-2">
            Waiting to Start
          </span>
        </div>

        {/* INFO */}
        <div className="mb-4 text-start small text-muted">
          <div>🔐 Join Policy: {meeting.join_policy}</div>
          <div>
            🕒 Created:{" "}
            {new Date(meeting.createdAt).toLocaleString()}
          </div>
        </div>

        {/* ACTIONS */}
        <button
          className="btn btn-success btn-lg w-100 rounded-pill mb-3"
          onClick={startMeeting}
          disabled={starting}
        >
          {starting ? "Starting Meeting..." : "Start Meeting"}
        </button>

        <button
          className="btn btn-outline-secondary w-100"
          onClick={() => navigate("/dashboard")}
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default MeetingStatusPage;
