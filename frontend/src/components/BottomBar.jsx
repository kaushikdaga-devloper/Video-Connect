import React from 'react';
import { 
  FiMic, 
  FiMicOff, 
  FiVideo, 
  FiVideoOff, 
  FiMonitor,
  FiPhone,
  FiUsers,
  FiMessageSquare,
  FiMoreVertical,
  FiBell
} from 'react-icons/fi';

const BottomBar = ({
  onToggleMic,
  onToggleVideo,
  onToggleScreenShare,
  onLeave,
  onToggleParticipants,
  onToggleChat,
  onMoreActions,
  isMuted,
  isVideoOff,
  isScreenSharing,
  isHost,
  showParticipants,
  showChat,
  waitingCount = 0
}) => {
  return (
    <div className="bottom-bar">
      <div className="container-fluid">
        <div className="row justify-content-center">
          <div className="col-12">
            <div className="d-flex justify-content-between align-items-center">
              
              {/* Left Controls (Primary Actions) */}
              <div className="d-flex gap-2">
                {/* Mic Control */}
                <button
                  className={`control-button ${isMuted ? 'danger' : ''}`}
                  onClick={onToggleMic}
                  aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
                  title={isMuted ? "Unmute" : "Mute"}
                >
                  {isMuted ? <FiMicOff size={20} /> : <FiMic size={20} />}
                </button>

                {/* Camera Control */}
                <button
                  className={`control-button ${isVideoOff ? 'danger' : ''}`}
                  onClick={onToggleVideo}
                  aria-label={isVideoOff ? "Turn on camera" : "Turn off camera"}
                  title={isVideoOff ? "Turn on camera" : "Turn off camera"}
                >
                  {isVideoOff ? <FiVideoOff size={20} /> : <FiVideo size={20} />}
                </button>

                {/* Screen Share */}
                <button
                  className={`control-button ${isScreenSharing ? 'active' : ''}`}
                  onClick={onToggleScreenShare}
                  aria-label={isScreenSharing ? "Stop screen share" : "Share screen"}
                  title="Share screen"
                >
                  <FiMonitor size={20} />
                </button>
              </div>

              {/* Center Controls (Participants & Chat) */}
              <div className="d-flex gap-2">
                {/* Participants */}
                <button
                  className={`control-button ${showParticipants ? 'active' : ''}`}
                  onClick={onToggleParticipants}
                  aria-label="Show participants"
                  title="Participants"
                >
                  <FiUsers size={20} />
                </button>

                {/* Chat */}
                <button
                  className={`control-button ${showChat ? 'active' : ''}`}
                  onClick={onToggleChat}
                  aria-label="Show chat"
                  title="Chat"
                >
                  <FiMessageSquare size={20} />
                </button>

                {/* More Actions */}
                <button
                  className="control-button"
                  onClick={onMoreActions}
                  aria-label="More options"
                  title="More options"
                >
                  <FiMoreVertical size={20} />
                </button>
              </div>

              {/* Right Controls (Notifications & Leave) */}
              <div className="d-flex gap-2">
                {/* Waiting Room Notification (Host only) */}
                {isHost && waitingCount > 0 && (
                  <button
                    className="control-button danger position-relative"
                    onClick={onMoreActions}
                    aria-label={`${waitingCount} waiting participants`}
                    title="Waiting room"
                  >
                    <FiBell size={20} />
                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                      {waitingCount}
                      <span className="visually-hidden">waiting participants</span>
                    </span>
                  </button>
                )}

                {/* Leave/End Meeting */}
                <button
                  className="control-button danger large"
                  onClick={onLeave}
                  aria-label={isHost ? "End meeting for all" : "Leave meeting"}
                  title={isHost ? "End meeting" : "Leave meeting"}
                >
                  <FiPhone size={22} />
                  <span className="ms-2 d-none d-md-inline">
                    {isHost ? 'End' : 'Leave'}
                  </span>
                </button>
              </div>
            </div>

            {/* Mobile Hint */}
            <div className="d-md-none text-center mt-3">
              <small className="text-muted">Swipe up for more controls</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BottomBar;