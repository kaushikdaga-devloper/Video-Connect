import React, { useState, useEffect } from 'react';

const TopBar = ({
  title = 'Meeting',
  userRole = 'guest',
  onLeave,
  onToggleWaitingRoom,
  waitingCount = 0,
  meetingTime = 0 // in seconds
}) => {
  const [time, setTime] = useState(meetingTime);
  const [showMeetingInfo, setShowMeetingInfo] = useState(false);

  // Timer
  useEffect(() => {
    const interval = setInterval(() => {
      setTime(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="top-bar position-fixed top-0 start-0 w-100 bg-dark bg-opacity-90 border-bottom border-secondary" style={{ zIndex: 1040 }}>
      <div className="container-fluid px-4">
        <div className="d-flex align-items-center justify-content-between py-2">
          
          {/* Left Section: Meeting Info */}
          <div className="d-flex align-items-center gap-4">
            {/* Meeting Title */}
            <div className="meeting-title">
              <h6 className="mb-0 text-light fw-bold">
                📹 {title}
                {userRole === 'host' && (
                  <span className="badge bg-primary ms-2">Host</span>
                )}
              </h6>
              <small className="text-muted">
                Meeting ID: {/* You can add meeting ID here */}
              </small>
            </div>

            {/* Timer */}
            <div className="timer d-flex align-items-center gap-2">
              <div className="bg-dark border border-secondary rounded-pill px-3 py-1">
                <span className="text-light fw-medium">
                  ⏱️ {formatTime(time)}
                </span>
              </div>
            </div>
          </div>

          {/* Right Section: Controls */}
          <div className="d-flex align-items-center gap-3">
            
            {/* Waiting Room Button (Host only) */}
            {userRole === 'host' && (
              <button
                className="btn btn-outline-light position-relative"
                onClick={onToggleWaitingRoom}
              >
                🕒 Waiting Room
                {waitingCount > 0 && (
                  <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                    {waitingCount}
                    <span className="visually-hidden">waiting users</span>
                  </span>
                )}
              </button>
            )}

            {/* Info Button */}
            <button
              className="btn btn-outline-light rounded-circle"
              onClick={() => setShowMeetingInfo(!showMeetingInfo)}
              title="Meeting info"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/>
              </svg>
            </button>

            {/* Leave/End Button */}
            <button
              className={`btn ${userRole === 'host' ? 'btn-danger' : 'btn-outline-danger'}`}
              onClick={onLeave}
            >
              {userRole === 'host' ? 'End Meeting' : 'Leave'}
            </button>

          </div>
        </div>

        {/* Meeting Info Dropdown */}
        {showMeetingInfo && (
          <div className="meeting-info-dropdown bg-dark border border-secondary rounded-3 p-3 mt-2">
            <div className="row">
              <div className="col-md-6">
                <h6 className="text-light mb-3">Meeting Information</h6>
                <ul className="list-unstyled text-light small">
                  <li className="mb-2">
                    <strong>Title:</strong> {title}
                  </li>
                  <li className="mb-2">
                    <strong>Duration:</strong> {formatTime(time)}
                  </li>
                  <li className="mb-2">
                    <strong>Role:</strong> {userRole === 'host' ? 'Host' : 'Participant'}
                  </li>
                </ul>
              </div>
              <div className="col-md-6">
                <h6 className="text-light mb-3">Quick Actions</h6>
                <div className="d-grid gap-2">
                  <button className="btn btn-outline-light btn-sm">
                    Copy Meeting Link
                  </button>
                  <button className="btn btn-outline-light btn-sm">
                    Invite People
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .top-bar {
          backdrop-filter: blur(10px);
          height: 70px;
        }
        
        .meeting-info-dropdown {
          animation: slideDown 0.2s ease;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
        }
        
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .timer {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 20px;
          padding: 4px 12px;
        }
        
        .btn-outline-light:hover {
          background: rgba(255, 255, 255, 0.1);
        }
      `}</style>
    </div>
  );
};

export default TopBar;