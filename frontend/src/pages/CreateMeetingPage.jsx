import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/AuthStyles.css';

// ✅ CONFIRM API URL IS LOCALHOST
const API_URL = 'http://localhost:8000';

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
      const response = await fetch(`${API_URL}/meeting/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: "include",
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

      // ✅ FIX: Navigate to the STATUS Page (The "Ready" Page)
      // We pass the hostName in state so we don't lose it
      navigate(`/meeting/${data.meeting_id}/ready`, {
        state: { 
          hostName: meetingConfig.hostName,
          passcode: meetingConfig.passcode 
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

            <div className="text-center mb-4">
              <h3 className="brand-logo text-primary">VideoConnect</h3>
              <p className="text-muted small">Host a New Secure Session</p>
            </div>

            <div className="card shadow-lg border-0 rounded-4 overflow-hidden">
              <div className="card-body p-5">
                <h2 className="fw-bold text-center mb-4">Host a Meeting</h2>

                <form onSubmit={handleCreate}>
                  {/* Host Name */}
                  <div className="form-floating mb-3">
                    <input type="text" className="form-control bg-light border-0" id="hostName" name="hostName" placeholder="Host Name" value={meetingConfig.hostName} onChange={handleChange} required />
                    <label htmlFor="hostName">Host Display Name</label>
                  </div>

                  {/* Meeting Title */}
                  <div className="form-floating mb-3">
                    <input type="text" className="form-control bg-light border-0" id="meetingTitle" name="meetingTitle" placeholder="Meeting Title" value={meetingConfig.meetingTitle} onChange={handleChange} required />
                    <label htmlFor="meetingTitle">Meeting Topic / Title</label>
                  </div>

                  {/* Passcode */}
                  <div className="form-floating mb-4">
                    <input type="password" className="form-control bg-light border-0" id="passcode" name="passcode" placeholder="Set Passcode" value={meetingConfig.passcode} onChange={handleChange} />
                    <label htmlFor="passcode">Set Passcode (Optional)</label>
                  </div>

                  {/* Waiting Room Toggle */}
                  <div className="form-check form-switch mb-4">
                    <input className="form-check-input" type="checkbox" role="switch" id="enableWaitingRoom" name="enableWaitingRoom" checked={meetingConfig.enableWaitingRoom} onChange={handleChange} />
                    <label className="form-check-label small text-muted" htmlFor="enableWaitingRoom">
                      Enable Waiting Room (Host approval required)
                    </label>
                  </div>

                  <button type="submit" className="btn btn-success w-100 py-3 fw-bold rounded-pill shadow-sm" disabled={loading}>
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