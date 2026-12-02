import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/AuthStyles.css';

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const CreateMeetingPage = ({ isLoggedIn }) => {
  const navigate = useNavigate();
  const [meetingConfig, setMeetingConfig] = useState({
    hostName: isLoggedIn ? 'Authenticated User' : '', 
    meetingTitle: '',
    passcode: '',
    enableWaitingRoom: false
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setMeetingConfig({
      ...meetingConfig,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 🔥 MOBILE FIX: Manually grab the token from storage
      const localToken = localStorage.getItem("authToken");

      const response = await fetch(`${API_URL}/meeting/create`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          // 🔥 SEND TOKEN EXPLICITLY IN HEADER (Fixes Auth Denied on Mobile)
          ...(localToken && { 'Authorization': `Bearer ${localToken}` })
        },
        credentials: "include", // Keep this for web cookies
        body: JSON.stringify({
          meeting_title: meetingConfig.meetingTitle,
          meeting_passcode: meetingConfig.passcode,
          join_policy: meetingConfig.enableWaitingRoom ? 'waiting_room' : 'open'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create meeting');
      }

      // ✅ Navigate to Status Page with all details
      navigate(`/meeting/${data.meeting_id}/ready`, {
        state: { 
          hostName: meetingConfig.hostName,
          passcode: meetingConfig.passcode,
          meetingId: data.meeting_id
        }
      });

    } catch (error) {
      alert(error.message);
      console.error('Create meeting error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid auth-wrapper bg-light">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="card shadow-lg border-0 rounded-4 overflow-hidden">
              <div className="card-body p-5">
                <h2 className="fw-bold text-center mb-4">Host a Meeting</h2>

                <form onSubmit={handleCreate}>
                  <div className="form-floating mb-3">
                    <input type="text" className="form-control" name="hostName" value={meetingConfig.hostName} onChange={handleChange} required />
                    <label>Host Display Name</label>
                  </div>

                  <div className="form-floating mb-3">
                    <input type="text" className="form-control" name="meetingTitle" value={meetingConfig.meetingTitle} onChange={handleChange} required />
                    <label>Meeting Topic</label>
                  </div>

                  <div className="form-floating mb-4">
                    <input type="password" className="form-control" name="passcode" value={meetingConfig.passcode} onChange={handleChange} />
                    <label>Set Passcode (Optional)</label>
                  </div>

                  <div className="form-check form-switch mb-4">
                    <input className="form-check-input" type="checkbox" role="switch" name="enableWaitingRoom" checked={meetingConfig.enableWaitingRoom} onChange={handleChange} />
                    <label className="form-check-label small text-muted">Enable Waiting Room</label>
                  </div>

                  <button type="submit" className="btn btn-success w-100 py-3 fw-bold rounded-pill" disabled={loading}>
                     {loading ? 'Creating...' : 'Create Meeting'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateMeetingPage;