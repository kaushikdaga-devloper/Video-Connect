import React, { useState, useEffect } from 'react';
import { FiUser, FiClock, FiLogOut, FiVideo, FiShield } from 'react-icons/fi';

const WaitingRoomGuest = ({ meetingId, displayName, onCancel }) => {
  const [waitingTime, setWaitingTime] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setWaitingTime(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatWaitingTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="waiting-room-container">
      <div className="waiting-room-card">
        {/* Header */}
        <div className="mb-5">
          <div className="waiting-spinner mb-4" aria-hidden="true"></div>
          <h3 className="fw-semibold mb-3">Waiting to Join</h3>
          <p className="text-muted">
            The host will admit you shortly
          </p>
        </div>

        {/* Guest Information Card */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-4">
            <div className="d-flex align-items-center mb-4">
              <div className="rounded-circle bg-primary bg-opacity-10 p-3 me-3">
                <FiUser size={24} className="text-primary" />
              </div>
              <div>
                <h5 className="fw-semibold mb-1">{displayName}</h5>
                <span className="badge bg-primary bg-opacity-10 text-primary">
                  Guest Participant
                </span>
              </div>
            </div>
            
            <div className="row g-3">
              <div className="col-6">
                <div className="text-center p-3 bg-light rounded">
                  <FiVideo className="text-muted mb-2" size={20} />
                  <div className="small text-muted mb-1">Meeting ID</div>
                  <div className="fw-semibold font-monospace">{meetingId}</div>
                </div>
              </div>
              <div className="col-6">
                <div className="text-center p-3 bg-light rounded">
                  <FiClock className="text-muted mb-2" size={20} />
                  <div className="small text-muted mb-1">Waiting Time</div>
                  <div className="fw-semibold">{formatWaitingTime(waitingTime)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Status Indicator */}
        <div className="alert alert-info border-0 bg-opacity-10 d-flex align-items-center mb-4" role="alert">
          <div className="pulse-animation me-3">
            <FiShield size={20} className="text-info" />
          </div>
          <div>
            <p className="mb-0 small">
              <strong>You're in the waiting room</strong><br />
              The host has been notified and will admit you soon
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="d-grid gap-2">
          <button
            className="btn btn-outline-secondary"
            onClick={onCancel}
            aria-label="Leave waiting room"
          >
            <FiLogOut className="me-2" />
            Leave Waiting Room
          </button>
        </div>

        {/* Footer Note */}
        <div className="mt-4 pt-3 border-top">
          <p className="small text-muted mb-0 text-center">
            <i className="bi bi-info-circle me-1"></i>
            Your place in line is secured. Please wait for the host.
          </p>
        </div>
      </div>
    </div>
  );
};

export default WaitingRoomGuest;