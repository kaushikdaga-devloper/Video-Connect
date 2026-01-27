// frontend/src/components/MediaControls.jsx
import React, { useState, useEffect } from "react";
import { 
  FiMic, 
  FiMicOff, 
  FiVideo, 
  FiVideoOff, 
  FiMonitor, 
  FiPhone,
  FiSettings,
  FiMessageSquare,
  FiUsers,
  FiMaximize2,
  FiMinimize2,
  FiMoreVertical,
  FiCopy,
  FiShare2,
  FiVolume2,
  FiVolumeX,
  FiCamera,
  FiCameraOff,
  FiGrid,
  FiUser,
  FiShield,
  FiBell,
  FiAirplay
} from "react-icons/fi";

const MediaControls = ({ 
  onLeave, 
  isHost = false, 
  room, 
  isMobile = false,
  canUnmute = true,
  onToggleFullscreen
}) => {
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [activeControls, setActiveControls] = useState({
    audio: true,
    video: true,
    screen: false
  });

  /* ===============================
     FULLSCREEN HANDLING
  =============================== */
  useEffect(() => {
    const handleFullscreenChange = () => {
      const fullscreen = !!document.fullscreenElement;
      setIsFullscreen(fullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (onToggleFullscreen) {
      onToggleFullscreen();
    } else {
      const elem = document.documentElement;
      if (!document.fullscreenElement) {
        elem.requestFullscreen().catch(err => {
          console.error(`Fullscreen error: ${err.message}`);
        });
      } else {
        document.exitFullscreen();
      }
    }
  };

  /* ===============================
     ROOM CONTROLS
  =============================== */
  const getLocalParticipant = () => {
    if (!room || !room.localParticipant) return null;
    return room.localParticipant;
  };

  const handleToggleMic = async () => {
    const participant = getLocalParticipant();
    if (!participant) return;

    try {
      if (muted) {
        await participant.setMicrophoneEnabled(true);
        setMuted(false);
        setActiveControls(prev => ({ ...prev, audio: true }));
      } else {
        await participant.setMicrophoneEnabled(false);
        setMuted(true);
        setActiveControls(prev => ({ ...prev, audio: false }));
      }
    } catch (error) {
      console.error("Mic toggle error:", error);
      setMuted(!muted);
      setActiveControls(prev => ({ ...prev, audio: !prev.audio }));
    }
  };

  const handleToggleVideo = async () => {
    const participant = getLocalParticipant();
    if (!participant) return;

    try {
      if (videoOff) {
        await participant.setCameraEnabled(true);
        setVideoOff(false);
        setActiveControls(prev => ({ ...prev, video: true }));
      } else {
        await participant.setCameraEnabled(false);
        setVideoOff(true);
        setActiveControls(prev => ({ ...prev, video: false }));
      }
    } catch (error) {
      console.error("Video toggle error:", error);
      setVideoOff(!videoOff);
      setActiveControls(prev => ({ ...prev, video: !prev.video }));
    }
  };

  const handleToggleScreenShare = async () => {
    const participant = getLocalParticipant();
    if (!participant) return;

    try {
      if (screenSharing) {
        await participant.setScreenShareEnabled(false);
        setScreenSharing(false);
        setActiveControls(prev => ({ ...prev, screen: false }));
      } else {
        await participant.setScreenShareEnabled(true);
        setScreenSharing(true);
        setActiveControls(prev => ({ ...prev, screen: true }));
      }
    } catch (error) {
      console.error("Screen share error:", error);
      setScreenSharing(!screenSharing);
      setActiveControls(prev => ({ ...prev, screen: !prev.screen }));
    }
  };

  const handleCopyMeetingLink = () => {
    const link = window.location.href;
    navigator.clipboard.writeText(link);
    
    // Show notification
    const notification = document.createElement('div');
    notification.className = 'position-fixed top-20 start-50 translate-middle-x p-3 bg-success text-white rounded shadow-lg z-5';
    notification.innerHTML = '<i class="bi bi-check-circle me-2"></i>Meeting link copied to clipboard!';
    notification.style.transition = 'all 0.3s ease';
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.style.opacity = '0';
      notification.style.transform = 'translateX(-50%) translateY(-20px)';
      setTimeout(() => {
        document.body.removeChild(notification);
      }, 300);
    }, 2000);
  };

  /* ===============================
     MOBILE CONTROLS
  =============================== */
  if (isMobile) {
    return (
      <div className="control-dock mobile-dock">
        {/* Main Controls */}
        <div className="d-flex justify-content-around align-items-center w-100">
          {/* Mic Button */}
          <button
            className={`control-btn ${muted ? 'danger' : 'primary'}`}
            onClick={handleToggleMic}
            data-tooltip={muted ? "Unmute" : "Mute"}
            disabled={!canUnmute && muted}
          >
            {muted ? <FiMicOff size={18} /> : <FiMic size={18} />}
          </button>

          {/* Video Button */}
          <button
            className={`control-btn ${videoOff ? 'danger' : 'primary'}`}
            onClick={handleToggleVideo}
            data-tooltip={videoOff ? "Turn on camera" : "Turn off camera"}
          >
            {videoOff ? <FiVideoOff size={18} /> : <FiVideo size={18} />}
          </button>

          {/* More Menu */}
          <button
            className="control-btn primary"
            onClick={() => setShowMoreMenu(!showMoreMenu)}
            data-tooltip="More options"
          >
            <FiMoreVertical size={18} />
          </button>

          {/* Screen Share */}
          <button
            className={`control-btn ${screenSharing ? 'success' : 'primary'}`}
            onClick={handleToggleScreenShare}
            data-tooltip={screenSharing ? "Stop sharing" : "Share screen"}
          >
            <FiMonitor size={18} />
          </button>

          {/* Leave Button */}
          <button
            className={`control-btn ${isHost ? 'danger' : 'warning'}`}
            onClick={onLeave}
            data-tooltip={isHost ? "End meeting" : "Leave meeting"}
          >
            <FiPhone size={18} />
          </button>
        </div>

        {/* More Menu (Mobile) */}
        {showMoreMenu && (
          <div className="more-menu-mobile position-absolute bottom-full mb-2 bg-dark rounded-3 p-3 shadow-lg border border-secondary"
               style={{ width: '200px', left: '50%', transform: 'translateX(-50%)' }}>
            <div className="d-flex flex-column gap-2">
              <button className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-between">
                <span>Participants</span>
                <FiUsers size={16} />
              </button>
              <button className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-between">
                <span>Chat</span>
                <FiMessageSquare size={16} />
              </button>
              <button className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-between"
                      onClick={toggleFullscreen}>
                <span>{isFullscreen ? "Exit Fullscreen" : "Fullscreen"}</span>
                {isFullscreen ? <FiMinimize2 size={16} /> : <FiMaximize2 size={16} />}
              </button>
              <button className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-between"
                      onClick={handleCopyMeetingLink}>
                <span>Copy Link</span>
                <FiCopy size={16} />
              </button>
              {isHost && (
                <button className="btn btn-outline-warning btn-sm d-flex align-items-center justify-content-between">
                  <span>Host Controls</span>
                  <FiShield size={16} />
                </button>
              )}
            </div>
          </div>
        )}

        <style jsx>{`
          .mobile-dock {
            width: 100%;
            padding: 12px;
            background: rgba(0, 0, 0, 0.9);
            backdrop-filter: blur(20px);
            border-radius: 25px;
            border: 1px solid rgba(255, 255, 255, 0.1);
          }
          
          .more-menu-mobile {
            z-index: 1002;
          }
        `}</style>
      </div>
    );
  }

  /* ===============================
     DESKTOP CONTROLS (Premium Zoom Style)
  =============================== */
  return (
    <div className="control-dock">
      {/* Left Section: Media Controls */}
      <div className="d-flex align-items-center gap-2">
        {/* Mic Control */}
        <button
          className={`control-btn ${muted ? 'danger' : 'primary'}`}
          onClick={handleToggleMic}
          data-tooltip={muted ? "Unmute (Ctrl+D)" : "Mute (Ctrl+D)"}
          disabled={!canUnmute && muted}
        >
          {muted ? <FiMicOff size={20} /> : <FiMic size={20} />}
          {muted && <span className="position-absolute top-0 end-0 translate-middle badge rounded-circle bg-danger border border-2 border-dark"
                         style={{ width: '10px', height: '10px' }}></span>}
        </button>

        {/* Video Control */}
        <button
          className={`control-btn ${videoOff ? 'danger' : 'primary'}`}
          onClick={handleToggleVideo}
          data-tooltip={videoOff ? "Start Video (Ctrl+E)" : "Stop Video (Ctrl+E)"}
        >
          {videoOff ? <FiVideoOff size={20} /> : <FiVideo size={20} />}
          {videoOff && <span className="position-absolute top-0 end-0 translate-middle badge rounded-circle bg-danger border border-2 border-dark"
                            style={{ width: '10px', height: '10px' }}></span>}
        </button>

        {/* Divider */}
        <div className="control-divider"></div>

        {/* Screen Share */}
        <button
          className={`control-btn ${screenSharing ? 'success' : 'primary'}`}
          onClick={handleToggleScreenShare}
          data-tooltip={screenSharing ? "Stop Sharing (Ctrl+Shift+S)" : "Share Screen (Ctrl+Shift+S)"}
        >
          <FiMonitor size={20} />
          {screenSharing && <span className="position-absolute top-0 end-0 translate-middle badge rounded-circle bg-success border border-2 border-dark"
                                 style={{ width: '10px', height: '10px' }}></span>}
        </button>
      </div>

      {/* Center Section: Meeting Actions */}
      <div className="d-flex align-items-center gap-2">
        {/* Participants */}
        <button
          className="control-btn primary"
          data-tooltip="Participants (Ctrl+Shift+P)"
        >
          <FiUsers size={20} />
        </button>

        {/* Chat */}
        <button
          className="control-btn primary"
          data-tooltip="Chat (Ctrl+Shift+H)"
        >
          <FiMessageSquare size={20} />
        </button>

        {/* More Actions Menu */}
        <div className="position-relative">
          <button
            className="control-btn primary"
            onClick={() => setShowMoreMenu(!showMoreMenu)}
            data-tooltip="More"
          >
            <FiMoreVertical size={20} />
          </button>

          {/* More Menu Dropdown */}
          {showMoreMenu && (
            <div className="more-menu position-absolute bottom-full mb-2 bg-dark rounded-3 p-3 shadow-lg border border-secondary"
                 style={{ width: '240px', right: '0', zIndex: 1002 }}>
              <div className="d-flex flex-column gap-2">
                <h6 className="text-white mb-2 small fw-semibold">Meeting Options</h6>
                
                <button className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-between"
                        onClick={toggleFullscreen}>
                  <span className="d-flex align-items-center gap-2">
                    {isFullscreen ? <FiMinimize2 size={16} /> : <FiMaximize2 size={16} />}
                    {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                  </span>
                  <small className="text-muted">F11</small>
                </button>
                
                <button className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-between"
                        onClick={handleCopyMeetingLink}>
                  <span className="d-flex align-items-center gap-2">
                    <FiCopy size={16} />
                    Copy Invitation
                  </span>
                  <small className="text-muted">Ctrl+I</small>
                </button>
                
                <button className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-between">
                  <span className="d-flex align-items-center gap-2">
                    <FiShare2 size={16} />
                    Share Meeting
                  </span>
                </button>
                
                <div className="dropdown-divider border-secondary my-2"></div>
                
                {isHost && (
                  <>
                    <h6 className="text-warning mb-2 small fw-semibold">Host Controls</h6>
                    <button className="btn btn-outline-warning btn-sm d-flex align-items-center justify-content-between">
                      <span className="d-flex align-items-center gap-2">
                        <FiShield size={16} />
                        Security
                      </span>
                    </button>
                    <button className="btn btn-outline-warning btn-sm d-flex align-items-center justify-content-between">
                      <span className="d-flex align-items-center gap-2">
                        <FiBell size={16} />
                        Waiting Room
                      </span>
                    </button>
                    <div className="dropdown-divider border-secondary my-2"></div>
                  </>
                )}
                
                <button className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-between"
                        onClick={() => setShowSettings(true)}>
                  <span className="d-flex align-items-center gap-2">
                    <FiSettings size={16} />
                    Settings
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Section: Leave Meeting */}
      <div className="d-flex align-items-center gap-2">
        {/* End/Leave Meeting */}
        <button
          className={`control-btn ${isHost ? 'danger' : 'warning'} px-4`}
          onClick={onLeave}
          data-tooltip={isHost ? "End Meeting for All (Alt+Q)" : "Leave Meeting (Ctrl+W)"}
          style={{ width: 'auto', borderRadius: '25px', gap: '8px' }}
        >
          <FiPhone size={18} />
          <span className="d-none d-md-inline fw-semibold">
            {isHost ? "End" : "Leave"}
          </span>
        </button>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="settings-panel position-absolute bottom-full mb-2 bg-dark rounded-3 p-4 shadow-lg border border-secondary"
             style={{ width: '300px', left: '50%', transform: 'translateX(-50%)', zIndex: 1003 }}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="text-white mb-0">Settings</h6>
            <button className="btn btn-sm btn-outline-light" onClick={() => setShowSettings(false)}>
              <i className="bi bi-x"></i>
            </button>
          </div>
          
          <div className="mb-3">
            <label className="form-label text-white small">Audio Input</label>
            <select className="form-select form-select-sm bg-dark text-white border-secondary">
              <option>Default Microphone</option>
              <option>Microphone 2</option>
            </select>
          </div>
          
          <div className="mb-3">
            <label className="form-label text-white small">Video Input</label>
            <select className="form-select form-select-sm bg-dark text-white border-secondary">
              <option>Default Camera</option>
              <option>Camera 2</option>
            </select>
          </div>
          
          <div className="mb-3">
            <label className="form-label text-white small">Speaker</label>
            <select className="form-select form-select-sm bg-dark text-white border-secondary">
              <option>Default Speaker</option>
              <option>Headphones</option>
            </select>
          </div>
          
          <div className="form-check form-switch mb-3">
            <input className="form-check-input" type="checkbox" id="noiseSuppression" defaultChecked />
            <label className="form-check-label text-white small" htmlFor="noiseSuppression">
              Noise Suppression
            </label>
          </div>
          
          <div className="form-check form-switch mb-3">
            <input className="form-check-input" type="checkbox" id="echoCancellation" defaultChecked />
            <label className="form-check-label text-white small" htmlFor="echoCancellation">
              Echo Cancellation
            </label>
          </div>
          
          <button className="btn btn-outline-light btn-sm w-100" onClick={() => setShowSettings(false)}>
            Close
          </button>
        </div>
      )}

      {/* Click Outside Handler for Menus */}
      {(showMoreMenu || showSettings) && (
        <div className="position-fixed top-0 left-0 w-100 h-100 z-1"
             onClick={() => {
               setShowMoreMenu(false);
               setShowSettings(false);
             }}
             style={{ cursor: 'default' }}></div>
      )}

      <style jsx>{`
        .control-dock {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 28px;
          background: rgba(0, 0, 0, 0.85);
          backdrop-filter: blur(25px) saturate(180%);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 50px;
          box-shadow: 0 12px 48px rgba(0, 0, 0, 0.5);
          gap: 20px;
          min-width: 600px;
        }
        
        .control-btn {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 20px;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.18);
        }
        
        .control-btn::before {
          content: attr(data-tooltip);
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%) translateY(-8px);
          background: rgba(0, 0, 0, 0.9);
          color: white;
          padding: 8px 12px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
          opacity: 0;
          pointer-events: none;
          transition: all 0.2s ease;
          z-index: 1004;
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        .control-btn:hover {
          transform: translateY(-4px) scale(1.1);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
        }
        
        .control-btn:hover::before {
          opacity: 1;
          transform: translateX(-50%) translateY(-12px);
        }
        
        .control-btn:active {
          transform: translateY(-1px) scale(0.98);
        }
        
        .control-btn.primary {
          background: rgba(255, 255, 255, 0.12);
        }
        
        .control-btn.primary:hover {
          background: rgba(255, 255, 255, 0.2);
          border-color: rgba(255, 255, 255, 0.3);
        }
        
        .control-btn.danger {
          background: linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%);
        }
        
        .control-btn.danger:hover {
          background: linear-gradient(135deg, #ff7875 0%, #ff4d4f 100%);
        }
        
        .control-btn.warning {
          background: linear-gradient(135deg, #fa8c16 0%, #faad14 100%);
        }
        
        .control-btn.warning:hover {
          background: linear-gradient(135deg, #faad14 0%, #fa8c16 100%);
        }
        
        .control-btn.success {
          background: linear-gradient(135deg, #52c41a 0%, #73d13d 100%);
        }
        
        .control-btn.success:hover {
          background: linear-gradient(135deg, #73d13d 0%, #52c41a 100%);
        }
        
        .control-btn.disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        
        .control-btn.disabled:hover {
          transform: none !important;
        }
        
        .control-divider {
          width: 1px;
          height: 28px;
          background: rgba(255, 255, 255, 0.2);
        }
        
        .more-menu, .settings-panel {
          backdrop-filter: blur(20px);
          animation: slideIn 0.2s ease-out;
        }
        
        @media (max-width: 992px) {
          .control-dock {
            min-width: auto;
            padding: 10px 20px;
          }
          
          .control-btn {
            width: 48px;
            height: 48px;
            font-size: 18px;
          }
          
          .control-btn::before {
            display: none;
          }
        }
        
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default MediaControls;