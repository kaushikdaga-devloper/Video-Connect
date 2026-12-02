// frontend/src/components/ParticipantsSidebar.jsx
import React, { useState } from "react";
import { 
  FiUser, 
  FiMic, 
  FiMicOff, 
  FiVideo, 
  FiVideoOff, 
  FiMapPin,
  FiX,
  FiUserX,
  FiMoreVertical,
  FiSearch,
  FiUserCheck,
  FiCheck,
  FiMonitor
} from "react-icons/fi";

const ParticipantsSidebar = ({ 
  participants = [], 
  isHost = false, 
  socket,           
  meetingId,        
  onPinParticipant,
  onToggleScreenShare,
  onAssignHost,
  pinnedParticipantId = null,
  activeSpeakerId = null
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showMoreMenu, setShowMoreMenu] = useState(null);
  const [selectedParticipants, setSelectedParticipants] = useState([]);

  // Filter participants based on search
  const filteredParticipants = participants.filter(participant =>
    participant.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    participant.id?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group participants
  const hosts = filteredParticipants.filter(p => p.isHost);
  const guests = filteredParticipants.filter(p => !p.isHost);
  const sortedParticipants = [...hosts, ...guests];

  // Handle pin participant
  const handlePinParticipant = (participantId) => {
    if (onPinParticipant) {
      onPinParticipant(pinnedParticipantId === participantId ? null : participantId);
    }
  };

  // Handle select participant for batch operations
  const handleSelectParticipant = (participantId) => {
    setSelectedParticipants(prev => 
      prev.includes(participantId) 
        ? prev.filter(id => id !== participantId)
        : [...prev, participantId]
    );
  };

  // Handle select all
  const handleSelectAll = () => {
    if (selectedParticipants.length === filteredParticipants.length) {
      setSelectedParticipants([]);
    } else {
      setSelectedParticipants(filteredParticipants.map(p => p.id));
    }
  };

  /* =========================================================================
     🔥 LOGIC INTEGRATION: CONNECTING TO YOUR SERVER.JS EVENTS
     ========================================================================= */

  // 1. Mute Logic
  const handleMuteAction = (participantId, shouldMute) => {
    if (!isHost || !socket) return;
    
    console.log(`Sending Mute: ${shouldMute} for ${participantId}`);
    socket.emit("mute_participant", {
      meeting_id: meetingId,
      participantId: participantId,
      mute: shouldMute
    });
  };

  // 2. Video Logic
  const handleVideoAction = (participantId, shouldStopVideo) => {
    if (!isHost || !socket) return;

    console.log(`Sending Video Stop: ${shouldStopVideo} for ${participantId}`);
    socket.emit("toggle_video", {
      meeting_id: meetingId,
      participantId: participantId,
      videoOff: shouldStopVideo
    });
  };

  // 3. Kick Logic
  const handleKickAction = (participantId) => {
    if (!isHost || !socket) return;

    if (window.confirm("Are you sure you want to remove this participant?")) {
        console.log(`Kicking user: ${participantId}`);
        socket.emit("kick_participant", {
          meeting_id: meetingId,
          participantId: participantId
        });
    }
  };

  const handleScreenSharePermission = (participant) => {
    if (!isHost || !socket || participant.screenShareAllAllowed) return;
    onToggleScreenShare?.(participant.id, !participant.screenShareAllowed);
  };

  const handleAssignHost = (participant) => {
    if (!isHost || !participant.canTransferHost) return;
    if (window.confirm(`Transfer host privileges to ${participant.name}?`)) {
      onAssignHost?.(participant.id);
    }
  };

  /* =========================================================================
     BATCH OPERATIONS
     ========================================================================= */

  // Handle batch mute/unmute
  const handleBatchMute = (mute) => {
    selectedParticipants.forEach(id => {
       handleMuteAction(id, mute);
    });
    setSelectedParticipants([]);
  };

  // Handle batch video toggle
  const handleBatchVideoToggle = (videoOff) => {
    selectedParticipants.forEach(id => {
       handleVideoAction(id, videoOff);
    });
    setSelectedParticipants([]);
  };

  // Handle batch kick
  const handleBatchKick = () => {
    if (window.confirm(`Remove ${selectedParticipants.length} selected participants?`)) {
      selectedParticipants.forEach(id => {
         // Bypass the individual confirm for batch
         if(isHost && socket) {
             socket.emit("kick_participant", {
                meeting_id: meetingId,
                participantId: id
             });
         }
      });
      setSelectedParticipants([]);
    }
  };

  return (
    <div className="participants-sidebar glass-panel h-100 d-flex flex-column">
      {/* Header */}
      <div className="p-4 border-bottom border-secondary">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h5 className="fw-bold text-white mb-1">
              <FiUser className="me-2" />
              Participants
            </h5>
            <p className="text-muted small mb-0">
              {participants.length} in meeting • {hosts.length} host{hosts.length !== 1 ? 's' : ''}
            </p>
          </div>
          
          <div className="d-flex gap-2">
            {selectedParticipants.length > 0 && (
              <div className="d-flex gap-1">
                <button 
                  className="btn btn-sm btn-outline-danger"
                  onClick={handleBatchKick}
                  title="Remove selected"
                >
                  <FiUserX size={14} />
                </button>
                <button 
                  className="btn btn-sm btn-outline-warning"
                  onClick={() => handleBatchMute(true)}
                  title="Mute selected"
                >
                  <FiMicOff size={14} />
                </button>
                <button 
                  className="btn btn-sm btn-outline-info"
                  onClick={() => handleBatchVideoToggle(true)}
                  title="Stop video for selected"
                >
                  <FiVideoOff size={14} />
                </button>
              </div>
            )}
            
            {pinnedParticipantId && (
              <button 
                className="btn btn-sm btn-outline-primary"
                onClick={() => handlePinParticipant(pinnedParticipantId)}
              >
                <FiMapPin className="me-1" />
                Clear Pin
              </button>
            )}
          </div>
        </div>

        {/* Search and Bulk Actions */}
        <div className="d-flex gap-2 mb-3">
          <div className="position-relative flex-grow-1">
            <FiSearch className="position-absolute top-50 start-3 translate-middle-y text-muted" size={16} />
            <input
              type="text"
              className="form-control form-control-sm ps-5 bg-dark border-secondary text-white"
              placeholder="Search participants..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search participants"
            />
          </div>
          
          {isHost && (
            <div className="dropdown">
              <button 
                className="btn btn-sm btn-outline-light dropdown-toggle"
                type="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                <FiMoreVertical />
              </button>
              <ul className="dropdown-menu dropdown-menu-end bg-dark border-secondary">
                <li>
                  <button 
                    className="dropdown-item text-white"
                    onClick={handleSelectAll}
                  >
                    <FiCheck className="me-2" />
                    {selectedParticipants.length === filteredParticipants.length ? 'Deselect All' : 'Select All'}
                  </button>
                </li>
                <li><hr className="dropdown-divider border-secondary" /></li>
                <li>
                  <button 
                    className="dropdown-item text-white"
                    onClick={() => handleBatchMute(true)}
                  >
                    <FiMicOff className="me-2" />
                    Mute Selected
                  </button>
                </li>
                <li>
                  <button 
                    className="dropdown-item text-white"
                    onClick={() => handleBatchMute(false)}
                  >
                    <FiMic className="me-2" />
                    Unmute Selected
                  </button>
                </li>
                <li><hr className="dropdown-divider border-secondary" /></li>
                <li>
                  <button 
                    className="dropdown-item text-danger"
                    onClick={handleBatchKick}
                  >
                    <FiUserX className="me-2" />
                    Remove Selected
                  </button>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
      
      {/* Participants List */}
      <div className="flex-grow-1 overflow-auto position-relative">
        {filteredParticipants.length === 0 ? (
          <div className="text-center text-muted p-5">
            <FiUser size={48} className="opacity-25 mb-3" />
            <p className="mb-2">No participants found</p>
            <small className="text-muted">
              {searchQuery ? 'Try a different search' : 'Participants will appear here when they join'}
            </small>
          </div>
        ) : (
          <div className="participants-list">
            {sortedParticipants.map((participant) => {
              const isPinned = participant.id === pinnedParticipantId;
              const isSpeaking = participant.id === activeSpeakerId;
              const isSelected = selectedParticipants.includes(participant.id);
              
              return (
                <div 
                  key={participant.id} 
                  className={`participant-item position-relative border-bottom border-secondary ${
                    isSelected ? 'selected' : ''
                  } ${
                    isPinned ? 'pinned' : ''
                  } ${
                    isSpeaking ? 'speaking' : ''
                  }`}
                  onClick={() => isHost && handleSelectParticipant(participant.id)}
                  style={{ cursor: isHost ? 'pointer' : 'default' }}
                >
                  {/* Selection Checkbox (Host Only) */}
                  {isHost && (
                    <div className="selection-checkbox position-absolute start-3 top-50 translate-middle-y">
                      <input
                        type="checkbox"
                        className="form-check-input"
                        checked={isSelected}
                        onChange={() => handleSelectParticipant(participant.id)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Select ${participant.name}`}
                      />
                    </div>
                  )}
                  
                  <div className="d-flex align-items-center p-3">
                    {/* Avatar */}
                    <div className="position-relative me-3">
                      <div className={`avatar-circle ${participant.isScreenSharing ? 'screen-sharing' : ''} ${
                        participant.isMuted ? 'muted' : ''
                      }`}>
                        <span className="avatar-initial">
                          {participant.name?.charAt(0).toUpperCase() || 'U'}
                        </span>
                        
                        {/* Status Indicators */}
                        {participant.isHost && (
                          <div className="host-badge position-absolute top-0 start-100 translate-middle">
                            <FiUserCheck size={12} className="text-warning" />
                          </div>
                        )}
                        
                        {isSpeaking && (
                          <div className="speaking-indicator" title="Speaking">
                            <div className="pulse"></div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Info */}
                    <div className="flex-grow-1">
                      <div className="d-flex align-items-center mb-1">
                        <div className="participant-name me-2">
                          {participant.name || 'Guest'}
                          {participant.isLocal && <span className="text-primary ms-2">(You)</span>}
                        </div>
                        
                        <div className="participant-tags d-flex gap-1">
                          {participant.isHost && (
                            <span className="badge bg-warning text-dark small">
                              Host
                            </span>
                          )}
                          {isPinned && (
                            <span className="badge bg-primary small">
                              <FiMapPin size={10} className="me-1" />
                              Pinned
                            </span>
                          )}
                          {participant.isScreenSharing && (
                            <span className="badge bg-success small">
                              <FiMonitor size={10} className="me-1" />
                              Sharing
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="participant-status d-flex align-items-center gap-3">
                        <div className="d-flex align-items-center gap-1">
                          <div className={`status-icon ${participant.isMuted ? 'muted' : 'active'}`}>
                            {participant.isMuted ? <FiMicOff size={12} /> : <FiMic size={12} />}
                          </div>
                          <small className="status-text">
                            {participant.isMuted ? 'Muted' : 'Unmuted'}
                          </small>
                        </div>
                        
                        <div className="d-flex align-items-center gap-1">
                          <div className={`status-icon ${participant.isVideoOff ? 'off' : 'active'}`}>
                            {participant.isVideoOff ? <FiVideoOff size={12} /> : <FiVideo size={12} />}
                          </div>
                          <small className="status-text">
                            {participant.isVideoOff ? 'Video Off' : 'Video On'}
                          </small>
                        </div>
                      </div>
                    </div>
                    
                    {/* Actions */}
                    <div className="participant-actions d-flex gap-1">
                      {/* Pin Button */}
                      <button
                        className={`btn btn-sm ${isPinned ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => handlePinParticipant(participant.id)}
                        title={isPinned ? "Unpin from main view" : "Pin to main view"}
                        aria-label={isPinned ? "Unpin participant" : "Pin participant"}
                      >
                        <FiMapPin size={14} />
                      </button>
                      
                      {/* Host Controls */}
                      {isHost && !participant.isHost && (
                        <div className="dropdown">
                          <button 
                            className="btn btn-sm btn-outline-light dropdown-toggle"
                            type="button"
                            data-bs-toggle="dropdown"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowMoreMenu(showMoreMenu === participant.id ? null : participant.id);
                            }}
                            aria-label="More actions"
                          >
                            <FiMoreVertical size={14} />
                          </button>
                          
                          <ul className="dropdown-menu dropdown-menu-end bg-dark border-secondary">
                            <li>
                              <button 
                                className="dropdown-item text-white"
                                disabled={participant.screenShareAllAllowed}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMuteAction(participant.id, !participant.isMuted);
                                }}
                              >
                                {participant.isMuted ? (
                                  <>
                                    <FiMic className="me-2" />
                                    Unmute
                                  </>
                                ) : (
                                  <>
                                    <FiMicOff className="me-2" />
                                    Mute
                                  </>
                                )}
                              </button>
                            </li>
                            <li>
                              <button 
                                className="dropdown-item text-white"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleVideoAction(participant.id, !participant.isVideoOff);
                                }}
                              >
                                {participant.isVideoOff ? (
                                  <>
                                    <FiVideo className="me-2" />
                                    Start Video
                                  </>
                                ) : (
                                  <>
                                    <FiVideoOff className="me-2" />
                                    Stop Video
                                  </>
                                )}
                              </button>
                            </li>
                            <li>
                              <button
                                className="dropdown-item text-white"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleScreenSharePermission(participant);
                                }}
                              >
                                <FiMonitor className="me-2" />
                                {participant.screenShareAllAllowed
                                  ? "Allowed for everyone"
                                  : participant.screenShareAllowed
                                    ? "Revoke screen share"
                                    : "Allow screen share"}
                              </button>
                            </li>
                            {participant.canTransferHost && (
                              <li>
                                <button
                                  className="dropdown-item text-warning"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAssignHost(participant);
                                  }}
                                >
                                  <FiUserCheck className="me-2" />
                                  Make host
                                </button>
                              </li>
                            )}
                            <li><hr className="dropdown-divider border-secondary" /></li>
                            <li>
                              <button 
                                className="dropdown-item text-danger"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleKickAction(participant.id);
                                }}
                              >
                                <FiUserX className="me-2" />
                                Remove
                              </button>
                            </li>
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-top border-secondary bg-dark">
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <small className="text-muted">
              {selectedParticipants.length > 0 ? (
                <>
                  <FiUserCheck className="me-1" />
                  {selectedParticipants.length} selected
                </>
              ) : (
                <>
                  <FiUser className="me-1" />
                  {participants.length} participant{participants.length !== 1 ? 's' : ''}
                </>
              )}
            </small>
          </div>
          
          <div className="d-flex gap-2">
            {isHost && selectedParticipants.length > 0 && (
              <>
                <button 
                  className="btn btn-sm btn-outline-light"
                  onClick={() => handleBatchMute(true)}
                  title="Mute selected"
                >
                  <FiMicOff size={12} />
                </button>
                <button 
                  className="btn btn-sm btn-outline-light"
                  onClick={() => handleBatchVideoToggle(true)}
                  title="Stop video for selected"
                >
                  <FiVideoOff size={12} />
                </button>
                <button 
                  className="btn btn-sm btn-outline-danger"
                  onClick={handleBatchKick}
                  title="Remove selected"
                >
                  <FiUserX size={12} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* FIXED: Standard Style Tag (No jsx attribute) */}
      <style>{`
        .participants-sidebar {
          background: rgba(26, 26, 26, 0.95);
          backdrop-filter: blur(20px);
        }
        
        .participant-item {
          transition: all 0.2s ease;
          cursor: pointer;
        }
        
        .participant-item:hover {
          background: rgba(255, 255, 255, 0.05);
        }
        
        .participant-item.selected {
          background: rgba(13, 110, 253, 0.15);
          border-left: 3px solid #0d6efd;
        }
        
        .participant-item.pinned {
          background: rgba(14, 120, 249, 0.1);
          border-left: 3px solid #0e78f9;
        }
        
        .participant-item.speaking {
          background: rgba(0, 230, 118, 0.1);
        }
        
        .selection-checkbox {
          z-index: 1;
        }
        
        .selection-checkbox .form-check-input {
          width: 18px;
          height: 18px;
          cursor: pointer;
          background-color: #2a2a2a;
          border: 2px solid #444;
        }
        
        .selection-checkbox .form-check-input:checked {
          background-color: #0d6efd;
          border-color: #0d6efd;
        }
        
        .avatar-circle {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 1.2rem;
          position: relative;
          transition: all 0.3s ease;
        }
        
        .avatar-circle.screen-sharing {
          border: 2px solid #52c41a;
          box-shadow: 0 0 0 2px rgba(82, 196, 26, 0.3);
        }
        
        .avatar-circle.muted {
          opacity: 0.8;
        }
        
        .avatar-initial {
          text-transform: uppercase;
        }
        
        .host-badge {
          background: #ffd700;
          border-radius: 50%;
          width: 20px;
          height: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #1a1a1a;
        }
        
        .speaking-indicator {
          position: absolute;
          bottom: 0;
          right: 0;
          width: 16px;
          height: 16px;
          background: #00e676;
          border: 2px solid #1a1a1a;
          border-radius: 50%;
          z-index: 2;
        }
        
        .pulse {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: #00e676;
          animation: pulse 2s infinite;
        }
        
        @keyframes pulse {
          0% {
            transform: scale(0.8);
            opacity: 0.7;
          }
          50% {
            transform: scale(1.2);
            opacity: 0.3;
          }
          100% {
            transform: scale(0.8);
            opacity: 0.7;
          }
        }
        
        .participant-name {
          color: #fff;
          font-weight: 500;
          font-size: 0.95rem;
        }
        
        .participant-tags .badge {
          font-size: 0.7rem;
          font-weight: 500;
          padding: 2px 6px;
        }
        
        .status-icon {
          width: 20px;
          height: 20px;
          border-radius: 4px;
          background: rgba(255, 255, 255, 0.08);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .status-icon.muted {
          background: rgba(255, 77, 79, 0.2);
          color: #ff4d4f;
        }
        
        .status-icon.active {
          background: rgba(0, 230, 118, 0.2);
          color: #00e676;
        }
        
        .status-icon.off {
          background: rgba(255, 193, 7, 0.2);
          color: #ffc107;
        }
        
        .status-text {
          color: rgba(255, 255, 255, 0.7);
          font-size: 0.8rem;
        }
        
        .participant-actions .btn {
          padding: 4px 8px;
          border-radius: 6px;
        }
        
        .dropdown-menu {
          min-width: 180px;
        }
        
        .dropdown-item {
          padding: 8px 12px;
          font-size: 0.85rem;
        }
        
        .dropdown-item:hover {
          background: rgba(255, 255, 255, 0.1);
        }
        
        /* Scrollbar styling */
        .participants-list::-webkit-scrollbar {
          width: 6px;
        }
        
        .participants-list::-webkit-scrollbar-track {
          background: #1a1a1a;
        }
        
        .participants-list::-webkit-scrollbar-thumb {
          background: #444;
          border-radius: 3px;
        }
        
        .participants-list::-webkit-scrollbar-thumb:hover {
          background: #555;
        }
        
        @media (max-width: 768px) {
          .avatar-circle {
            width: 40px;
            height: 40px;
            font-size: 1rem;
          }
          
          .participant-name {
            font-size: 0.85rem;
          }
          
          .participant-actions {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
};

export default ParticipantsSidebar;