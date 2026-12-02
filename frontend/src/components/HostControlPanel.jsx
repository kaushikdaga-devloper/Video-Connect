import React, { useState } from "react";
import { 
  FiUsers, 
  FiMessageSquare, 
  FiMic, 
  FiMicOff, 
  FiVideo, 
  FiVideoOff,
  FiCheck,
  FiX,
  FiUserX,
  FiLock,
  FiUnlock,
  FiBell,
  FiSettings,
  FiVolumeX,
  FiCameraOff,
  FiUserCheck,
  FiUserMinus,
  FiCopy,
  FiRefreshCw
} from "react-icons/fi";

const HostControlPanel = ({
  waitingParticipants = [],
  onAdmitGuest,
  onRejectGuest,
  onMuteAll,
  onToggleVideoAll,
  onToggleScreenShareAll,
  roomSettings = {},
  chatEnabled = true,
  onToggleChat,
  onEndMeeting,
  meetingId,
  onRefreshWaitingList,
  isMobile = false
}) => {
  const [meetingLocked, setMeetingLocked] = useState(false);
  const [notificationSound, setNotificationSound] = useState(true);
  const [autoAdmit, setAutoAdmit] = useState(false);
  const [allowUnmute, setAllowUnmute] = useState(roomSettings.allowUnmute !== false);

  /* ===============================
     HOST ACTIONS (Socket Integration)
  =============================== */
  const handleAdmitAll = () => {
    if (!window.confirm(`Admit all ${waitingParticipants.length} waiting participants?`)) return;
    waitingParticipants.forEach(participant => {
      onAdmitGuest(participant.participant_id, participant.name);
    });
  };

  const handleRejectAll = () => {
    if (!window.confirm(`Reject all ${waitingParticipants.length} waiting participants?`)) return;
    waitingParticipants.forEach(participant => {
      onRejectGuest(participant.participant_id);
    });
  };

  // 🔥 UPDATED: Emits 'mute_all' to server
  const handleMuteAll = () => {
    if (onMuteAll) onMuteAll(allowUnmute);
  };

  const handleToggleVideoAll = () => {
    onToggleVideoAll?.(roomSettings.allowVideo === false);
  };

  const handleToggleScreenShareAll = () => {
    onToggleScreenShareAll?.(!roomSettings.allowScreenShareAll);
  };

  // 🔥 UPDATED: Emits 'chat_disabled' to server
  const handleChatToggle = (isEnabled) => {
    if (onToggleChat) onToggleChat(isEnabled);
  };

  const copyMeetingLink = () => {
    const link = `${window.location.origin}/meeting/join?meetingId=${meetingId}`;
    navigator.clipboard.writeText(link);
    
    // Show toast notification
    const toast = document.createElement('div');
    toast.className = 'position-fixed top-0 start-50 translate-middle-x mt-3 p-2 bg-success text-white rounded';
    toast.style.zIndex = '9999';
    toast.innerHTML = '<i class="bi bi-check-circle me-2"></i>Meeting link copied to clipboard!';
    document.body.appendChild(toast);
    
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 2000);
  };

  const copyMeetingDetails = () => {
    const details = `Meeting ID: ${meetingId}\nLink: ${window.location.origin}/meeting/join?meetingId=${meetingId}`;
    navigator.clipboard.writeText(details);
    
    const toast = document.createElement('div');
    toast.className = 'position-fixed top-0 start-50 translate-middle-x mt-3 p-2 bg-info text-white rounded';
    toast.style.zIndex = '9999';
    toast.innerHTML = '<i class="bi bi-check-circle me-2"></i>Meeting details copied!';
    document.body.appendChild(toast);
    
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 2000);
  };

  return (
    <div className="host-control-panel h-100 d-flex flex-column">
      {/* Header */}
      <div className={`${isMobile ? 'p-3' : 'p-4'} border-bottom border-secondary`}>
        <div className="d-flex align-items-center justify-content-between">
          <div>
            <h5 className="fw-bold text-white mb-1">
              <FiUsers className="me-2 text-warning" />
              Host Controls
            </h5>
            <p className="text-muted small mb-0">
              Meeting ID: <span className="text-white font-monospace">{meetingId}</span>
            </p>
          </div>
          <span className="badge bg-warning text-dark d-flex align-items-center">
            <i className="bi bi-shield-fill me-1"></i> Host
          </span>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-grow-1 overflow-auto">
        {/* WAITING ROOM SECTION */}
        <div className="p-4 border-bottom border-secondary">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h6 className="text-white mb-0 d-flex align-items-center">
                <FiBell className="me-2" />
                Waiting Room
                {waitingParticipants.length > 0 && (
                  <span className="badge bg-danger ms-2">{waitingParticipants.length}</span>
                )}
              </h6>
              <small className="text-muted">People waiting to join</small>
            </div>
            {waitingParticipants.length > 0 && (
              <div className="d-flex gap-2">
                <button 
                  className="btn btn-success btn-sm d-flex align-items-center"
                  onClick={handleAdmitAll}
                >
                  <FiUserCheck className="me-1" /> Admit All
                </button>
                <button 
                  className="btn btn-danger btn-sm d-flex align-items-center"
                  onClick={handleRejectAll}
                >
                  <FiUserMinus className="me-1" /> Reject All
                </button>
              </div>
            )}
          </div>
          
          {waitingParticipants.length === 0 ? (
            <div className="text-center py-4">
              <FiUsers size={48} className="text-muted mb-3 opacity-25" />
              <p className="text-muted mb-2">No one in waiting room</p>
              <small className="text-muted">Participants will appear here when they request to join</small>
            </div>
          ) : (
            <div className="list-group">
              {waitingParticipants.map((participant) => (
                <div 
                  key={participant.participant_id} 
                  className="list-group-item bg-dark border-secondary d-flex justify-content-between align-items-center"
                >
                  <div className="d-flex align-items-center">
                    <div className="avatar me-3">
                      <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center"
                           style={{ width: '36px', height: '36px' }}>
                        {participant.name.charAt(0).toUpperCase()}
                      </div>
                    </div>
                    <div>
                      <div className="fw-medium text-white">{participant.name}</div>
                      <small className="text-muted">
                        {participant.is_guest ? 'Guest' : 'User'} • {new Date(participant.joined_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </small>
                    </div>
                  </div>
                  <div className="btn-group btn-group-sm">
                    <button 
                      className="btn btn-success d-flex align-items-center"
                      onClick={() => onAdmitGuest(participant.participant_id, participant.name)}
                      title="Admit"
                    >
                      <FiCheck />
                    </button>
                    <button 
                      className="btn btn-danger d-flex align-items-center"
                      onClick={() => onRejectGuest(participant.participant_id)}
                      title="Reject"
                    >
                      <FiX />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {waitingParticipants.length > 0 && (
            <div className="mt-3 text-center">
              <button 
                className="btn btn-outline-light btn-sm d-flex align-items-center mx-auto"
                onClick={onRefreshWaitingList}
              >
                <FiRefreshCw className="me-1" /> Refresh List
              </button>
            </div>
          )}
        </div>

        {/* ZOOM-STYLE BULK CONTROLS */}
        <div className="p-4 border-bottom border-secondary">
          <h6 className="text-white mb-3">
            <FiSettings className="me-2" />
            Meeting Controls
          </h6>
          
          <div className="row g-3">
            {/* Mute All Control */}
            <div className="col-12">
              <div className="bg-dark rounded border p-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div className="d-flex align-items-center">
                    <FiVolumeX className="me-3 text-danger" size={20} />
                    <div>
                      <div className="text-white small fw-bold">Mute All Participants</div>
                      <div className="text-muted small">Mute everyone except yourself</div>
                    </div>
                  </div>
                  <button 
                    className="btn btn-danger btn-sm"
                    onClick={handleMuteAll}
                  >
                    Mute All
                  </button>
                </div>
                <div className="form-check mt-2">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={allowUnmute}
                    onChange={(e) => setAllowUnmute(e.target.checked)}
                    id="allowUnmuteToggle"
                  />
                  <label className="form-check-label text-muted small" htmlFor="allowUnmuteToggle">
                    Allow participants to unmute themselves
                  </label>
                </div>
              </div>
            </div>

            {/* Stop Video for All */}
            <div className="col-12">
              <div className="bg-dark rounded border p-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center">
                    <FiCameraOff className="me-3 text-warning" size={20} />
                    <div>
                      <div className="text-white small fw-bold">Participant Video</div>
                        <div className="text-muted small">{roomSettings.allowVideo === false ? "Participants cannot enable cameras" : "Participants can use cameras"}</div>
                    </div>
                  </div>
                  <button 
                    className={`btn btn-sm ${roomSettings.allowVideo === false ? "btn-success" : "btn-warning"}`}
                    onClick={handleToggleVideoAll}
                  >
                    {roomSettings.allowVideo === false ? "Allow Video" : "Stop Video"}
                  </button>
                </div>
              </div>
            </div>

            <div className="col-12">
              <div className="d-flex justify-content-between align-items-center p-3 bg-dark rounded border">
                <div>
                  <div className="text-white small fw-bold">Screen Sharing</div>
                  <div className="text-muted small">Allow all participants to share their screen</div>
                </div>
                <div className="form-check form-switch">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={Boolean(roomSettings.allowScreenShareAll)}
                    onChange={handleToggleScreenShareAll}
                    aria-label="Allow all participants to share their screen"
                    style={{ width: "3em", height: "1.5em" }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* MEETING SETTINGS */}
        <div className="p-4 border-bottom border-secondary">
          <h6 className="text-white mb-3">
            <FiSettings className="me-2" />
            Meeting Settings
          </h6>
          
          <div className="row g-3">
            {/* Chat Control */}
            <div className="col-12">
              <div className="d-flex justify-content-between align-items-center p-3 bg-dark rounded border">
                <div className="d-flex align-items-center">
                  <FiMessageSquare className="me-3 text-primary" />
                  <div>
                    <div className="text-white small fw-bold">Chat</div>
                    <div className="text-muted small">Allow participants to send messages</div>
                  </div>
                </div>
                <div className="form-check form-switch">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={chatEnabled}
                    onChange={(e) => handleChatToggle(e.target.checked)}
                    id="chatToggle"
                    style={{ width: '3em', height: '1.5em' }}
                  />
                </div>
              </div>
            </div>

            {/* Lock Meeting */}
            <div className="col-12">
              <div className="d-flex justify-content-between align-items-center p-3 bg-dark rounded border">
                <div className="d-flex align-items-center">
                  {meetingLocked ? (
                    <FiLock className="me-3 text-danger" />
                  ) : (
                    <FiUnlock className="me-3 text-success" />
                  )}
                  <div>
                    <div className="text-white small fw-bold">Lock Meeting</div>
                    <div className="text-muted small">Prevent new participants from joining</div>
                  </div>
                </div>
                <div className="form-check form-switch">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={meetingLocked}
                    onChange={(e) => setMeetingLocked(e.target.checked)}
                    id="lockToggle"
                    style={{ width: '3em', height: '1.5em' }}
                  />
                </div>
              </div>
            </div>

            {/* Auto Admit */}
            <div className="col-12">
              <div className="d-flex justify-content-between align-items-center p-3 bg-dark rounded border">
                <div className="d-flex align-items-center">
                  <FiUserCheck className="me-3 text-info" />
                  <div>
                    <div className="text-white small fw-bold">Auto Admit</div>
                    <div className="text-muted small">Automatically admit participants</div>
                  </div>
                </div>
                <div className="form-check form-switch">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={autoAdmit}
                    onChange={(e) => setAutoAdmit(e.target.checked)}
                    id="autoAdmitToggle"
                    style={{ width: '3em', height: '1.5em' }}
                  />
                </div>
              </div>
            </div>

            {/* Notification Sound */}
            <div className="col-12">
              <div className="d-flex justify-content-between align-items-center p-3 bg-dark rounded border">
                <div className="d-flex align-items-center">
                  <FiBell className="me-3 text-warning" />
                  <div>
                    <div className="text-white small fw-bold">Notification Sound</div>
                    <div className="text-muted small">Play sound for new participants</div>
                  </div>
                </div>
                <div className="form-check form-switch">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={notificationSound}
                    onChange={(e) => setNotificationSound(e.target.checked)}
                    id="soundToggle"
                    style={{ width: '3em', height: '1.5em' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="p-4">
          <h6 className="text-white mb-3">Quick Actions</h6>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <button 
                className="btn btn-outline-primary w-100 d-flex align-items-center justify-content-center gap-2 py-3"
                onClick={copyMeetingLink}
              >
                <FiCopy />
                Copy Invite Link
              </button>
            </div>
            <div className="col-12 col-md-6">
              <button 
                className="btn btn-outline-info w-100 d-flex align-items-center justify-content-center gap-2 py-3"
                onClick={copyMeetingDetails}
              >
                <FiCopy />
                Meeting Details
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* END MEETING BUTTON */}
      <div className="p-4 border-top border-secondary">
        <button
          className="btn btn-danger w-100 py-3 fw-bold rounded-pill d-flex align-items-center justify-content-center gap-2"
          onClick={onEndMeeting}
        >
          <FiUserX />
          End Meeting for All
        </button>
        <small className="text-muted text-center d-block mt-2">
          This will disconnect all participants immediately
        </small>
      </div>

      {/* STYLES */}
      <style>
        {`
          .host-control-panel {
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          }
          
          .list-group-item {
            background: rgba(255, 255, 255, 0.05);
            border-color: rgba(255, 255, 255, 0.1);
            transition: all 0.2s ease;
          }
          
          .list-group-item:hover {
            background: rgba(255, 255, 255, 0.1);
            transform: translateX(2px);
          }
          
          .avatar {
            flex-shrink: 0;
          }
          
          .form-check-input:checked {
            background-color: #0d6efd;
            border-color: #0d6efd;
          }
          
          .form-check-input {
            cursor: pointer;
          }
          
          .btn-group-sm > .btn {
            padding: 0.25rem 0.5rem;
          }
          
          @media (max-width: 767px) {
            .host-control-panel {
              border-radius: 0;
            }
            
            .btn {
              padding: 0.5rem;
            }
          }
        `}
      </style>
    </div>
  );
};

export default HostControlPanel;