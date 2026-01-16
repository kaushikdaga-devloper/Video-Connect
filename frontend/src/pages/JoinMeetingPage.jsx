import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import '../styles/AuthStyles.css';

// ✅ API URL (Localhost)
const API_URL = 'http://localhost:8000';

const JoinMeetingPage = ({ isLoggedIn }) => {
  const navigate = useNavigate();
  const { invite_id } = useParams();

  const [meetingData, setMeetingData] = useState({
    meetingInput: '',
    passcode: '',
    displayName: '' 
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isLoggedIn) {
      setMeetingData(prev => ({ ...prev, displayName: 'Authenticated User' })); 
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (invite_id) {
      setMeetingData(prev => ({ ...prev, meetingInput: invite_id }));
    }
  }, [invite_id]);

  const handleChange = (e) => {
    setMeetingData({ ...meetingData, [e.target.name]: e.target.value });
  };

  const extractMeetingId = (input) => {
    if (input.includes('/join/')) return input.split('/join/')[1];
    if (input.includes('/meeting/')) return input.split('/meeting/')[1];
    return input.trim();
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setLoading(true);

    const meeting_id = extractMeetingId(meetingData.meetingInput);

    if (!meeting_id) {
      alert("Please enter a valid meeting ID or link");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/meeting/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          meeting_id,
          meeting_passcode: meetingData.passcode
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to join meeting');
      }

      // ✅ FIX: Always navigate to the main room URL.
      // The MeetingRoom component handles the "Waiting Room" state internally.
      navigate(`/meeting/${meeting_id}`, { 
          state: { displayName: meetingData.displayName } 
      });

    } catch (error) {
      alert(error.message);
      console.error("Join meeting error:", error);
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
              <p className="text-muted small">Secure & Encrypted Conferencing</p>
            </div>
            <div className="card shadow-lg border-0 rounded-4 overflow-hidden">
              <div className="card-body p-5">
                <h2 className="fw-bold text-center mb-4">Join a Meeting</h2>
                {!isLoggedIn && (
                  <div className="alert alert-info py-2 mb-4 border-0" style={{ fontSize: '0.85rem' }}>
                    You are joining as a <strong>Guest</strong>.
                  </div>
                )}
                <form onSubmit={handleJoin}>
                  <div className="form-floating mb-3">
                    <input type="text" className="form-control bg-light border-0" id="meetingInput" name="meetingInput" placeholder="Meeting ID" value={meetingData.meetingInput} onChange={handleChange} required readOnly={!!invite_id} />
                    <label htmlFor="meetingInput">Meeting ID or Invite Link</label>
                  </div>
                  <div className="form-floating mb-3">
                    <input type="password" className="form-control bg-light border-0" id="passcode" name="passcode" placeholder="Passcode" value={meetingData.passcode} onChange={handleChange} />
                    <label htmlFor="passcode">Meeting Passcode (Optional)</label>
                  </div>
                  <div className="form-floating mb-4">
                    <input type="text" className="form-control bg-light border-0" id="displayName" name="displayName" placeholder="Name" value={meetingData.displayName} onChange={handleChange} required autoFocus={!!invite_id} />
                    <label htmlFor="displayName">Your Name</label>
                  </div>
                  <button type="submit" className="btn btn-primary w-100 py-3 fw-bold rounded-pill shadow-sm" disabled={loading}>{loading ? 'Joining...' : 'Join Now'}</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JoinMeetingPage;