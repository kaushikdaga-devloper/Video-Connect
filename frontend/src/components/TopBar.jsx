import React from 'react';
import { FiUsers, FiWifi, FiWifiOff, FiCopy, FiShare2 } from 'react-icons/fi';

const TopBar = ({ 
  isHost, 
  meetingTitle, 
  hostName, 
  meetingId, 
  participantCount,
  networkStatus,
  onCopyLink,
  onInvite,
  startedAt,
  elapsedSeconds
}) => {
  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="top-bar">
      <div className="container-fluid">
        <div className="row align-items-center g-2">
          {/* Left Section - Host Info (Desktop only) */}
          <div className="col-md-4 d-none d-md-block">
            {isHost && (
              <div className="d-flex align-items-center gap-3">
                <div className="host-badge rounded-circle bg-primary bg-opacity-10 p-2 d-flex align-items-center justify-content-center">
                  <span className="fw-semibold text-primary">H</span>
                </div>
                <div className="flex-grow-1">
                  <h6 className="fw-semibold mb-0 text-truncate">{meetingTitle || "Meeting"}</h6>
                  <small className="text-muted">Host: {hostName}</small>
                </div>
                <div className="d-flex gap-1">
                  <button 
                    className="btn btn-sm btn-outline-primary rounded-circle"
                    onClick={onCopyLink}
                    aria-label="Copy meeting link"
                    title="Copy link"
                  >
                    <FiCopy size={16} />
                  </button>
                  <button 
                    className="btn btn-sm btn-primary rounded-circle"
                    onClick={onInvite}
                    aria-label="Invite participants"
                    title="Invite"
                  >
                    <FiShare2 size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Center Section - Timer */}
          <div className="col-12 col-md-4 d-flex justify-content-center">
            {startedAt && (
              <div className="meeting-timer d-flex align-items-center gap-2">
                <div className="rounded-circle bg-primary bg-opacity-10 p-2 d-flex align-items-center justify-content-center">
                  <i className="bi bi-clock text-primary"></i>
                </div>
                <div>
                  <div className="fw-semibold">{formatTime(elapsedSeconds)}</div>
                  <small className="text-muted">Meeting duration</small>
                </div>
              </div>
            )}
          </div>

          {/* Right Section - Status */}
          <div className="col-md-4 d-none d-md-block text-end">
            <div className="d-flex align-items-center justify-content-end gap-3">
              {/* Participant Count */}
              <div className="d-flex align-items-center gap-2 bg-light rounded-pill px-3 py-1">
                <div className="rounded-circle bg-primary bg-opacity-10 p-1">
                  <FiUsers size={16} className="text-primary" />
                </div>
                <span className="fw-semibold">{participantCount}</span>
                <small className="text-muted">participants</small>
              </div>
              
              {/* Network Status */}
              <div className={`d-flex align-items-center gap-2 rounded-pill px-3 py-1 ${networkStatus === 'connected' ? 'bg-success bg-opacity-10' : 'bg-danger bg-opacity-10'}`}>
                {networkStatus === 'connected' ? 
                  <FiWifi size={16} className="text-success" /> : 
                  <FiWifiOff size={16} className="text-danger" />
                }
                <small className={networkStatus === 'connected' ? 'text-success' : 'text-danger'}>
                  {networkStatus === 'connected' ? 'Connected' : 'Poor Connection'}
                </small>
              </div>
            </div>
          </div>

          {/* Mobile View */}
          <div className="col-12 d-md-none">
            <div className="d-flex justify-content-between align-items-center">
              {/* Left: Meeting Info */}
              <div className="d-flex align-items-center gap-2">
                {isHost && (
                  <button 
                    className="btn btn-sm btn-outline-primary rounded-circle"
                    onClick={onCopyLink}
                    aria-label="Copy meeting link"
                  >
                    <FiCopy size={16} />
                  </button>
                )}
                {startedAt && (
                  <div className="d-flex align-items-center gap-1">
                    <i className="bi bi-clock text-primary"></i>
                    <span className="fw-semibold small">{formatTime(elapsedSeconds)}</span>
                  </div>
                )}
              </div>
              
              {/* Center: Meeting ID */}
              <div className="text-center">
                <small className="text-muted d-block">Meeting ID</small>
                <code className="small fw-semibold">{meetingId}</code>
              </div>
              
              {/* Right: Participant Count */}
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-primary rounded-pill">
                  <FiUsers className="me-1" size={12} /> {participantCount}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopBar;