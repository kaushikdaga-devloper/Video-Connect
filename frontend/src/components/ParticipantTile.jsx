// frontend/src/components/ParticipantTile.jsx
import React, { useRef, useEffect, useState } from "react";
import { 
  FiMic, 
  FiMicOff, 
  FiVideo, 
  FiVideoOff, 
  FiUser,
  FiPin,
  FiMonitor,
  FiVolume2,
  FiCrown
} from "react-icons/fi";

const ParticipantTile = ({ 
  trackRef, 
  isLocal = false, 
  participant: propParticipant,
  isSpeaking = false,
  onTileClick,
  onPinClick,
  isPinned = false,
  compact = false,
  isHost = false,
  isScreenSharing = false
}) => {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const [showControls, setShowControls] = useState(false);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);

  // Get participant from trackRef or props
  const participant = propParticipant || trackRef?.participant;
  
  // Track attachment
  useEffect(() => {
    if (videoRef.current && trackRef?.publication?.track) {
      try {
        trackRef.publication.track.attach(videoRef.current);
        setIsVideoLoaded(true);
      } catch (error) {
        console.error('Error attaching video track:', error);
      }
    }
    
    return () => {
      if (videoRef.current && trackRef?.publication?.track) {
        try {
          trackRef.publication.track.detach(videoRef.current);
        } catch (error) {
          console.error('Error detaching video track:', error);
        }
      }
    };
  }, [trackRef]);

  // Audio attachment
  useEffect(() => {
    if (!isLocal && audioRef.current && trackRef?.publication?.track) {
      try {
        trackRef.publication.track.attach(audioRef.current);
      } catch (error) {
        console.error('Error attaching audio track:', error);
      }
    }
    
    return () => {
      if (!isLocal && audioRef.current && trackRef?.publication?.track) {
        try {
          trackRef.publication.track.detach(audioRef.current);
        } catch (error) {
          console.error('Error detaching audio track:', error);
        }
      }
    };
  }, [trackRef, isLocal]);

  // Handle mouse events for controls
  const handleMouseEnter = () => setShowControls(true);
  const handleMouseLeave = () => setShowControls(false);

  // Render placeholder if no participant
  if (!participant) {
    return (
      <div 
        className={`participant-tile placeholder ${compact ? 'compact-mode' : ''} bg-dark d-flex align-items-center justify-content-center rounded glass-panel`}
      >
        <div className="text-center">
          <div className="rounded-circle bg-secondary bg-opacity-25 p-4 d-inline-flex align-items-center justify-content-center">
            <FiUser size={compact ? 24 : 36} className="text-light opacity-50" />
          </div>
          {!compact && <p className="mt-3 text-light opacity-75 small">Connecting...</p>}
        </div>
      </div>
    );
  }

  const isMuted = !participant.isMicrophoneEnabled;
  const isVideoOff = !participant.isCameraEnabled || !trackRef?.publication?.track;
  const participantName = participant.name || (isLocal ? "You" : "Guest");
  const isSharingScreen = participant.isScreenShareEnabled || isScreenSharing;

  // Determine tile classes
  const tileClasses = [
    'video-tile',
    'position-relative',
    'overflow-hidden',
    'h-100',
    'w-100',
    'rounded',
    'bg-black',
    'shadow-sm',
    isSpeaking ? 'speaking' : '',
    isPinned ? 'pinned' : '',
    isSharingScreen ? 'screen-sharing' : '',
    compact ? 'compact-mode' : ''
  ].filter(Boolean).join(' ');

  return (
    <div 
      className={tileClasses}
      onClick={(e) => {
        e.stopPropagation();
        onTileClick?.(participant.identity);
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role="button"
      tabIndex={onTileClick ? 0 : undefined}
      aria-label={`Participant: ${participantName}`}
    >
      {/* Video Container */}
      <div className="video-container h-100 w-100 position-relative">
        {/* Video or Avatar Fallback */}
        {trackRef?.publication?.track && !isVideoOff && !isSharingScreen ? (
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted={isLocal}
            className="h-100 w-100 object-fit-cover"
            onLoadedData={() => setIsVideoLoaded(true)}
            style={{ opacity: isVideoLoaded ? 1 : 0, transition: 'opacity 0.3s' }}
          />
        ) : isSharingScreen ? (
          <div className="h-100 w-100 d-flex align-items-center justify-content-center bg-gradient">
            <div className="text-center">
              <div className="rounded-circle bg-primary bg-opacity-25 p-4 d-inline-flex align-items-center justify-content-center mb-3">
                <FiMonitor size={compact ? 24 : 36} className="text-primary" />
              </div>
              <p className="text-white fw-medium mb-1">Screen Sharing</p>
              <small className="text-light opacity-75">{participantName}</small>
            </div>
          </div>
        ) : (
          <div className="h-100 w-100 d-flex align-items-center justify-content-center bg-dark">
            <div className="text-center">
              <div className="rounded-circle bg-secondary p-4 d-flex align-items-center justify-content-center mb-3"
                   style={{ width: compact ? '60px' : '100px', height: compact ? '60px' : '100px' }}>
                <span className="text-white fw-bold" style={{ fontSize: compact ? '1.2rem' : '2rem' }}>
                  {participantName.charAt(0).toUpperCase()}
                </span>
              </div>
              {!compact && <p className="text-white fw-medium">{participantName}</p>}
            </div>
          </div>
        )}

        {/* Screen Sharing Indicator */}
        {isSharingScreen && (
          <div className="position-absolute top-3 start-3 bg-success text-white px-2 py-1 rounded-pill d-flex align-items-center gap-2 small">
            <FiMonitor size={12} />
            <span>Sharing</span>
          </div>
        )}
      </div>

      {/* Premium Overlay */}
      <div className="tile-overlay position-absolute bottom-0 start-0 w-100 p-3">
        <div className="participant-info d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-2">
            {/* Status Indicators */}
            <div className={`status-dot rounded-circle ${isMuted ? 'bg-danger' : 'bg-success'}`} 
                 style={{ width: '10px', height: '10px' }} />
            
            {/* Participant Name and Badges */}
            <div className="d-flex align-items-center gap-2">
              <span className="participant-name text-truncate fw-medium small" 
                    style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)', maxWidth: '120px' }}>
                {participantName}
              </span>
              
              <div className="participant-badges d-flex gap-1">
                {isLocal && (
                  <span className="badge you-badge small">You</span>
                )}
                {isHost && (
                  <span className="badge host-badge small d-flex align-items-center gap-1">
                    <FiCrown size={10} />
                    Host
                  </span>
                )}
              </div>
            </div>
          </div>
          
          {/* Status Icons */}
          <div className="participant-status d-flex gap-2">
            {isMuted && (
              <div className="status-icon muted d-flex align-items-center justify-content-center" 
                   title="Muted">
                <FiMicOff size={12} />
              </div>
            )}
            {isVideoOff && !isSharingScreen && (
              <div className="status-icon video-off d-flex align-items-center justify-content-center"
                   title="Camera Off">
                <FiVideoOff size={12} />
              </div>
            )}
            {isSpeaking && !isMuted && (
              <div className="status-icon active d-flex align-items-center justify-content-center"
                   title="Speaking">
                <FiVolume2 size={12} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tile Controls (Hover/Pin) */}
      {(showControls || isPinned) && (
        <div className="tile-controls position-absolute top-3 end-3 d-flex gap-2">
          {/* Pin Button */}
          <button
            className={`control-btn ${isPinned ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onPinClick?.(participant.identity);
            }}
            title={isPinned ? "Unpin" : "Pin"}
            aria-label={isPinned ? "Unpin participant" : "Pin participant"}
          >
            <FiPin size={14} />
          </button>
          
          {/* Screen Sharing Indicator */}
          {isSharingScreen && (
            <button
              className="control-btn"
              title="Screen Sharing"
              aria-label="Screen Sharing"
              disabled
            >
              <FiMonitor size={14} />
            </button>
          )}
        </div>
      )}

      {/* Pin Badge */}
      {isPinned && (
        <div className="pin-badge d-flex align-items-center gap-2">
          <FiPin size={10} />
          <span>Pinned</span>
        </div>
      )}

      {/* Audio Render */}
      {!isLocal && trackRef?.publication?.track && (
        <audio ref={audioRef} autoPlay className="d-none" />
      )}

      {/* Microphone Mute Indicator (Large) */}
      {isMuted && (
        <div className="position-absolute top-50 start-50 translate-middle">
          <div className="rounded-circle bg-danger p-3 d-flex align-items-center justify-content-center"
               style={{ width: '60px', height: '60px', opacity: 0.8 }}>
            <FiMicOff size={24} className="text-white" />
          </div>
        </div>
      )}

      {/* CSS Styles */}
      <style jsx>{`
        .video-tile {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .video-tile:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4);
        }
        
        .video-tile.speaking {
          box-shadow: 0 0 0 3px rgba(0, 230, 118, 0.5);
          border: 2px solid #00e676;
        }
        
        .video-tile.pinned {
          border: 3px solid #0e78f9;
          box-shadow: 0 0 30px rgba(14, 120, 249, 0.4);
        }
        
        .video-tile.screen-sharing {
          border: 3px solid #52c41a;
        }
        
        .tile-overlay {
          background: linear-gradient(to top, rgba(0,0,0,0.8), transparent);
          transition: all 0.3s ease;
        }
        
        .control-btn {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: rgba(0, 0, 0, 0.7);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
          backdrop-filter: blur(10px);
        }
        
        .control-btn:hover {
          background: rgba(0, 0, 0, 0.9);
          transform: scale(1.1);
          border-color: rgba(255, 255, 255, 0.4);
        }
        
        .control-btn.active {
          background: #0e78f9;
          color: white;
        }
        
        .status-dot {
          min-width: 10px;
          min-height: 10px;
        }
        
        .status-icon {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
        }
        
        .status-icon.muted {
          background: rgba(255, 77, 79, 0.9);
        }
        
        .status-icon.video-off {
          background: rgba(82, 196, 26, 0.9);
        }
        
        .status-icon.active {
          background: rgba(0, 230, 118, 0.9);
        }
        
        .badge {
          font-size: 10px;
          padding: 2px 8px;
          border-radius: 10px;
          font-weight: 600;
        }
        
        .you-badge {
          background: linear-gradient(135deg, #0e78f9 0%, #4a9cff 100%);
          color: white;
        }
        
        .host-badge {
          background: linear-gradient(135deg, #ffd700 0%, #ffed4e 100%);
          color: #000;
        }
        
        .pin-badge {
          position: absolute;
          top: 12px;
          left: 12px;
          background: #0e78f9;
          color: white;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 6px;
          animation: slideIn 0.3s ease-out;
        }
        
        @media (max-width: 768px) {
          .participant-name {
            max-width: 80px !important;
            font-size: 12px;
          }
          
          .control-btn {
            width: 28px;
            height: 28px;
          }
          
          .tile-overlay {
            padding: 12px !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ParticipantTile;