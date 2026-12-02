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

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const MeetingStatusPage = () => {
  const { meeting_id } = useParams();
  const navigate = useNavigate();
  
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Copy States
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPasscode, setCopiedPasscode] = useState(false);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch(`${API_URL}/meeting/${meeting_id}/status`, {
          credentials: "include",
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
    if (!dateString) return "Just now";
    return new Date(dateString).toLocaleDateString(undefined, {
      weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  // ✅ FIXED: Handle Start Meeting Logic
  const handleStartMeeting = async () => {
    try {
        // 1. Set Status to ONGOING (Ignore 400 if already started)
        const startRes = await fetch(`${API_URL}/meeting/${meeting_id}/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include'
        });

        // 2. Fetch Token Immediately (Pre-fetch)
        const tokenRes = await fetch(`${API_URL}/meeting/${meeting_id}/token`, {
            method: 'GET',
            credentials: 'include'
        });

        const tokenData = await tokenRes.json();

        if (tokenRes.ok && tokenData.token) {
            // 3a. Success! Go to Room with Token (Direct Entry)
            console.log("✅ Token fetched! Entering Room...");
            navigate(`/meeting/${meeting_id}`, { 
                state: { 
                    livekitToken: tokenData.token, 
                    isHost: true,
                    livekitUrl: tokenData.livekitUrl 
                } 
            });
        } else {
            // 3b. Fallback: If token fetch fails, go to Room anyway (it will try to recover)
            console.warn("⚠️ Token fetch failed, attempting fallback entry...");
            navigate(`/meeting/${meeting_id}`, { state: { isHost: true } });
        }

    } catch (err) {
        console.error("Start Error:", err);
        // Always navigate to room for Host, don't leave them stuck here
        navigate(`/meeting/${meeting_id}`, { state: { isHost: true } });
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

  return (
    <div className="container-fluid min-vh-100 d-flex justify-content-center align-items-center bg-light py-5">
      <div className="card shadow-lg border-0 p-4" style={{ maxWidth: "600px", width: "100%", borderRadius: "20px" }}>
        
        {/* HEADER */}
        <div className="text-center mb-4">
          <h2 className="fw-bold mb-2">{meeting.meeting_title}</h2>
          <div className="d-flex justify-content-center gap-2">
            <span className="badge bg-warning text-dark px-3 py-2 rounded-pill d-flex align-items-center gap-2">
              <FiClock /> Waiting to Start
            </span>
            {meeting.join_policy === 'waiting_room' && (
              <span className="badge bg-info text-dark px-3 py-2 rounded-pill d-flex align-items-center gap-2">
                <FiShield /> Waiting Room On
              </span>
            )}
          </div>
          <p className="text-muted small mt-3">
             <FiCalendar className="me-1"/> Created: {formatDate(meeting.createdAt)}
          </p>
        </div>

        {/* 📋 INVITE DETAILS */}
        <div className="bg-light border rounded-4 p-4 mb-4">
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

        {/* ACTIONS */}
        <div className="d-grid gap-3">
            <button
                className="btn btn-success btn-lg rounded-pill shadow-sm fw-bold py-3"
                onClick={handleStartMeeting} 
            >
                Start Meeting Now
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