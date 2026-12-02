import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  FiCopy, 
  FiCheck, 
  FiLink, 
  FiHash, 
  FiLock, 
  FiCalendar, 
  FiShield, 
  FiClock
} from "react-icons/fi"; 
import { API_URL, getAuthHeaders } from "../utils/api";

const MeetingStatusPage = () => {
  const { meeting_id } = useParams();
  const navigate = useNavigate();
  
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  
  // Copy States
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPasscode, setCopiedPasscode] = useState(false);

  useEffect(() => {
    const fetchStatus = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${API_URL}/meeting/${meeting_id}/status`, {
          credentials: "include",
          headers: getAuthHeaders(),
        });

        if (!res.ok) throw new Error("Failed to fetch meeting status");
        
        const data = await res.json();
        setMeeting(data);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, [meeting_id]);

  const copyToClipboard = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === 'id') {
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 2000);
    } else if (type === 'link') {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
    } else if (type === 'passcode') {
        setCopiedPasscode(true);
        setTimeout(() => setCopiedPasscode(false), 2000);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Not recorded";
    return new Date(dateString).toLocaleDateString(undefined, {
      weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const handleStartMeeting = async () => {
    if (meeting.meeting_status === "ongoing") {
      navigate(`/meeting/${meeting_id}`);
      return;
    }

    if (meeting.meeting_status !== "scheduled") return;

    setActionLoading(true);
    setActionError("");
    try {
      const startRes = await fetch(`${API_URL}/meeting/${meeting_id}/start`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      });
      const startData = await startRes.json();
      if (startRes.status === 409) {
        navigate(`/meeting/${meeting_id}`);
        return;
      }
      if (!startRes.ok) {
        throw new Error(startData.message || "Unable to start this meeting");
      }

      const tokenRes = await fetch(`${API_URL}/meeting/${meeting_id}/token`, {
        credentials: "include",
        headers: getAuthHeaders(),
      });
      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.token) {
        throw new Error(tokenData.message || "Meeting started, but room access could not be prepared");
      }

      navigate(`/meeting/${meeting_id}`, {
        state: {
          livekitToken: tokenData.token,
          isHost: true,
          livekitUrl: tokenData.livekitUrl,
        },
      });
    } catch (err) {
      setActionError(err.message || "Unable to start this meeting");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRecreateMeeting = async () => {
    setActionLoading(true);
    setActionError("");
    try {
      const res = await fetch(`${API_URL}/meeting/${meeting_id}/recreate`, {
        method: "POST",
        credentials: "include",
        headers: getAuthHeaders(),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Unable to create a similar meeting");
      }

      navigate(`/meeting/${data.meeting_id}/ready`);
    } catch (err) {
      setActionError(err.message || "Unable to create a similar meeting");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return (
    <div className="d-flex vh-100 justify-content-center align-items-center bg-light">
      <div className="spinner-border text-primary" role="status"></div>
    </div>
  );

  if (error) return (
    <div className="d-flex vh-100 justify-content-center align-items-center bg-light">
      <div className="text-danger text-center">
        <h3>Error</h3>
        <p>{error}</p>
        <button className="btn btn-outline-dark" onClick={() => navigate("/dashboard")}>Back to Dashboard</button>
      </div>
    </div>
  );

  // Guest Link points to Join Page (so they go through verification)
  const meetingLink = meeting.meeting_passcode 
    ? `${window.location.origin}/meeting/join?meetingId=${meeting_id}&passcode=${meeting.meeting_passcode}`
    : `${window.location.origin}/meeting/join?meetingId=${meeting_id}`;
  const isFinished = ["ended", "expired", "deleted"].includes(meeting.meeting_status);
  const statusLabel = {
    scheduled: "Scheduled",
    ongoing: "In progress",
    ended: "Ended",
    expired: "Expired",
    deleted: "Deleted",
  }[meeting.meeting_status] || meeting.meeting_status;
  const formatDuration = (seconds) => {
    if (seconds == null || !Number.isFinite(Number(seconds))) return "Not recorded";
    if (Number(seconds) < 60) return "<1 min";
    const minutes = Math.floor(Number(seconds) / 60);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return hours > 0 ? `${hours}h ${remainingMinutes}m` : `${remainingMinutes}m`;
  };
  return (
    <div className="container-fluid min-vh-100 d-flex justify-content-center align-items-start bg-light py-4 py-md-5">
      <div className="card shadow-lg border-0 p-3 p-md-4" style={{ maxWidth: "760px", width: "100%", borderRadius: "20px" }}>
        
        {/* HEADER */}
        <div className="text-center mb-4">
          <h2 className="fw-bold mb-2">{meeting.meeting_title}</h2>
          <div className="d-flex justify-content-center gap-2">
            <span className={`badge ${isFinished ? "bg-secondary" : meeting.meeting_status === "ongoing" ? "bg-success" : "bg-warning text-dark"} px-3 py-2 rounded-pill d-flex align-items-center gap-2`}>
              <FiClock /> {statusLabel}
            </span>
            <span className="badge bg-info text-dark px-3 py-2 rounded-pill d-flex align-items-center gap-2">
                <FiShield /> {meeting.join_policy === "waiting_room" ? "Waiting room" : "Open access"}
              </span>
          </div>
          <p className="text-muted small mt-3">
             <FiCalendar className="me-1"/> Created: {formatDate(meeting.createdAt)}
          </p>
        </div>

        {!isFinished && (
          <div className="bg-light border rounded-4 p-3 p-md-4 mb-4">
            <label className="text-muted small fw-bold mb-3 text-uppercase d-block border-bottom pb-2">
              Invite Details
            </label>
            
            <div className="mb-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                    <small className="text-muted fw-bold">Guest Link</small>
                    <small className={`fw-bold ${copiedLink ? 'text-success' : 'text-primary'}`} style={{cursor:'pointer'}} onClick={() => copyToClipboard(meetingLink, 'link')}>
                       {copiedLink ? <><FiCheck/> Copied</> : 'Copy'}
                    </small>
                </div>
                <div className="d-flex align-items-center bg-white p-3 rounded border">
                    <FiLink className="text-muted flex-shrink-0 me-3 fs-5"/>
                    <span className="text-truncate text-dark small fw-medium flex-grow-1">{meetingLink}</span>
                    <button onClick={() => copyToClipboard(meetingLink, 'link')} className="btn btn-light btn-sm ms-2 border">
                        <FiCopy />
                    </button>
                </div>
            </div>

            <div className="row g-3">
                <div className="col-12 col-md-6">
                    <small className="text-muted fw-bold d-block mb-1">Meeting ID</small>
                    <div className="d-flex align-items-center bg-white p-2 rounded border">
                        <FiHash className="text-muted me-2"/>
                        <span className="fw-mono fs-5 flex-grow-1">{meeting_id}</span>
                        <button onClick={() => copyToClipboard(meeting_id, 'id')} className="btn btn-sm btn-link text-decoration-none">
                            {copiedId ? <FiCheck className="text-success"/> : <FiCopy className="text-muted"/>}
                        </button>
                    </div>
                </div>

                {meeting.meeting_passcode && (
                    <div className="col-12 col-md-6">
                        <small className="text-muted fw-bold d-block mb-1">Passcode</small>
                        <div className="d-flex align-items-center bg-white p-2 rounded border border-warning bg-warning bg-opacity-10">
                            <FiLock className="text-warning me-2"/>
                            <span className="fw-mono fs-5 flex-grow-1 text-dark">{meeting.meeting_passcode}</span>
                            <button onClick={() => copyToClipboard(meeting.meeting_passcode, 'passcode')} className="btn btn-sm btn-link text-decoration-none">
                                {copiedPasscode ? <FiCheck className="text-success"/> : <FiCopy className="text-muted"/>}
                            </button>
                        </div>
                    </div>
                )}
            </div>
          </div>
        )}

        {isFinished && (
          <div className="bg-light border rounded-4 p-3 p-md-4 mb-4">
            <p className="fw-semibold mb-3">
              This meeting is finished and cannot be started again. Create a new meeting with the same settings to meet again.
            </p>
            <div className="row g-3">
              <div className="col-6 col-md-4">
                <small className="text-muted d-block">Participants joined</small>
                <span className="fw-semibold">{meeting.participant_count ?? 0}</span>
              </div>
              <div className="col-6 col-md-4">
                <small className="text-muted d-block">Peak at once</small>
                <span className="fw-semibold">{meeting.peak_participant_count ?? 0}</span>
              </div>
              <div className="col-6 col-md-4">
                <small className="text-muted d-block">Duration</small>
                <span className="fw-semibold">{formatDuration(meeting.duration_seconds)}</span>
              </div>
              <div className="col-6 col-md-4">
                <small className="text-muted d-block">Ended</small>
                <span className="fw-semibold">{formatDate(meeting.ended_at)}</span>
              </div>
            </div>
          </div>
        )}

        {/* ACTIONS */}
        <div className="d-grid gap-3">
            {actionError && <div className="alert alert-danger mb-0" role="alert">{actionError}</div>}
            <button
                className={`btn ${isFinished ? "btn-primary" : "btn-success"} btn-lg rounded-pill shadow-sm fw-bold py-3`}
                onClick={isFinished ? handleRecreateMeeting : handleStartMeeting}
                disabled={actionLoading}
            >
                {actionLoading
                  ? "Please wait..."
                  : isFinished
                    ? "Create similar meeting"
                    : meeting.meeting_status === "ongoing"
                      ? "Join meeting"
                      : "Start meeting now"}
            </button>
            <button className="btn btn-outline-secondary rounded-pill fw-bold" onClick={() => navigate("/dashboard")}>
                Back to Dashboard
            </button>
        </div>
      </div>
    </div>
  );
};

export default MeetingStatusPage;