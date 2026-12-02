// frontend/src/components/ParticipantTile.jsx
import React, { useRef, useEffect, useState } from "react";
import { useIsSpeaking } from "@livekit/components-react";
import { Track } from "livekit-client";
import { 
  FiMic, 
  FiMicOff, 
  FiVideo, 
  FiVideoOff, 
  FiUser,
  FiMapPin as FiPin,
  FiMonitor,
  FiVolume2
} from "react-icons/fi";
import { FaCrown } from "react-icons/fa";

const ParticipantTile = ({ 
  trackRef, 
  isLocal = false, 
  participant: propParticipant,
  isSpeaking = false,
  onTileClick,
  onParticipantClick,
  onPinClick,
  isPinned = false,
  compact = false,
  isHost = false,
  isScreenSharing = false
}) => {
  const videoRef = useRef(null);
  const [showControls, setShowControls] = useState(false);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);

  // Get participant from trackRef or props
  const participant = propParticipant || trackRef?.participant;
  const isParticipantLocal = Boolean(isLocal || participant?.isLocal);
  const liveKitSpeaking = useIsSpeaking(participant);
  
  // Track attachment
  useEffect(() => {
    const element = videoRef.current;
    const track = trackRef?.publication?.track;
    if (element && track) {
      try {
        track.attach(element);
      } catch (error) {
        console.error('Error attaching video track:', error);
      }
    }
    
    return () => {
      if (element && track) {
        try {
          track.detach(element);
        } catch (error) {
          console.error('Error detaching video track:', error);
        }
      }
    };
  }, [trackRef]);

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
  const isSharingScreen = trackRef?.source === Track.Source.ScreenShare || participant.isScreenShareEnabled || isScreenSharing;
  const isVideoOff = !trackRef?.publication?.track || (!isSharingScreen && !participant.isCameraEnabled);
  const participantName = participant.name || (isParticipantLocal ? "You" : "Guest");
  const isActivelySpeaking = isSpeaking || liveKitSpeaking;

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
    isActivelySpeaking ? 'speaking' : '',
    isPinned ? 'pinned' : '',
    isSharingScreen ? 'screen-sharing' : '',
    compact ? 'compact-mode' : ''
  ].filter(Boolean).join(' ');

  return (
    <div 
      className={tileClasses}
      onClick={(e) => {
        e.stopPropagation();
        (onTileClick || onParticipantClick)?.(participant.identity);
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
        {trackRef?.publication?.track && !isVideoOff ? (
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted={isParticipantLocal}
            className={`h-100 w-100 ${isSharingScreen ? 'object-fit-contain' : 'object-fit-cover'}`}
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
                {isParticipantLocal && (
                  <span className="badge you-badge small">You</span>
                )}
                {isHost && (
                  <span className="badge host-badge small d-flex align-items-center gap-1">
                    <FaCrown size={10} />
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
            {isActivelySpeaking && !isMuted && (
              <div className="status-icon active d-flex align-items-center justify-content-center"
                   title="Speaking">
                <FiVolume2 size={12} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tile Controls (Hover/Pin) */}
      {(showControls || isPinned) && !compact && (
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

      {/* Microphone Mute Indicator (Large) */}
      {isMuted && (
        <div className="position-absolute top-50 start-50 translate-middle">
          <div className="rounded-circle bg-danger p-3 d-flex align-items-center justify-content-center"
               style={{ width: '60px', height: '60px', opacity: 0.8 }}>
            <FiMicOff size={24} className="text-white" />
          </div>
        </div>
      )}

    </div>
  );
};

export default ParticipantTile;
