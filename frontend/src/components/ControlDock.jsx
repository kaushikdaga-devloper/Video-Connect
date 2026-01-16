import React from 'react';
import { FiMic, FiMicOff, FiVideo, FiVideoOff, FiMonitor, 
         FiMessageSquare, FiLogOut, FiUsers } from 'react-icons/fi';

const ControlDock = ({
  isAudioMuted,
  isVideoMuted,
  isScreenSharing,
  onToggleAudio,
  onToggleVideo,
  onShareScreen,
  onToggleChat,
  onLeave,
  onToggleWaitingRoom,
  waitingCount
}) => {
  return (
    <div style={styles.dock}>
      <div style={styles.leftControls}>
        <button 
          style={{...styles.button, ...(isAudioMuted ? styles.buttonActive : {})}}
          onClick={onToggleAudio}
          title={isAudioMuted ? "Unmute" : "Mute"}
        >
          {isAudioMuted ? <FiMicOff size={20} /> : <FiMic size={20} />}
        </button>
        
        <button 
          style={{...styles.button, ...(isVideoMuted ? styles.buttonActive : {})}}
          onClick={onToggleVideo}
          title={isVideoMuted ? "Start Video" : "Stop Video"}
        >
          {isVideoMuted ? <FiVideoOff size={20} /> : <FiVideo size={20} />}
        </button>
        
        <button 
          style={{...styles.button, ...(isScreenSharing ? styles.buttonSharing : {})}}
          onClick={onShareScreen}
          title={isScreenSharing ? "Stop Sharing" : "Share Screen"}
        >
          <FiMonitor size={20} />
        </button>
      </div>
      
      <div style={styles.centerControls}>
        <button 
          style={styles.button}
          onClick={onToggleChat}
          title="Chat"
        >
          <FiMessageSquare size={20} />
        </button>
        
        {onToggleWaitingRoom && (
          <button 
            style={styles.button}
            onClick={onToggleWaitingRoom}
            title="Waiting Room"
          >
            <FiUsers size={20} />
            {waitingCount > 0 && (
              <span style={styles.badge}>{waitingCount}</span>
            )}
          </button>
        )}
      </div>
      
      <div style={styles.rightControls}>
        <button 
          style={{...styles.button, ...styles.leaveButton}}
          onClick={onLeave}
          title="Leave Meeting"
        >
          <FiLogOut size={20} />
          <span style={styles.leaveText}>Leave</span>
        </button>
      </div>
    </div>
  );
};

const styles = {
  dock: {
    backgroundColor: '#2a2a2a',
    padding: '10px 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid #444'
  },
  button: {
    backgroundColor: '#444',
    border: 'none',
    color: '#fff',
    width: '50px',
    height: '50px',
    borderRadius: '25px',
    margin: '0 5px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s'
  },
  buttonActive: {
    backgroundColor: '#dc3545'
  },
  buttonSharing: {
    backgroundColor: '#28a745'
  },
  leaveButton: {
    backgroundColor: '#dc3545',
    width: '100px'
  },
  leaveText: {
    marginLeft: '5px',
    fontSize: '14px',
    fontWeight: '500'
  },
  badge: {
    position: 'absolute',
    top: '-5px',
    right: '-5px',
    backgroundColor: '#dc3545',
    color: '#fff',
    borderRadius: '10px',
    padding: '2px 6px',
    fontSize: '12px'
  },
  leftControls: {
    display: 'flex'
  },
  centerControls: {
    display: 'flex'
  },
  rightControls: {
    display: 'flex'
  }
};

export default ControlDock;