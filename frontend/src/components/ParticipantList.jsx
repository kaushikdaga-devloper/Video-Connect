import React from 'react';
import { FiUser, FiMic, FiMicOff, FiVideo, FiVideoOff, FiX, FiCrown } from 'react-icons/fi';
import { MdScreenShare } from 'react-icons/md';

const ParticipantList = ({ participants, onClose }) => {
  return (
    <div className="participant-list">
      <div className="participant-header">
        <h3>Participants ({participants.length})</h3>
        <button className="close-btn" onClick={onClose}>
          <FiX size={20} />
        </button>
      </div>
      
      <div className="participant-scroll">
        {participants.map((participant) => (
          <div key={participant.id} className={`participant-item ${participant.isSpeaking ? 'speaking' : ''}`}>
            <div className="participant-avatar">
              <FiUser size={20} />
            </div>
            
            <div className="participant-info">
              <div className="participant-name">
                <span>{participant.name}</span>
                {participant.isHost && <FiCrown className="host-icon" title="Host" />}
                {participant.isScreenSharing && <MdScreenShare className="share-icon" title="Sharing Screen" />}
              </div>
              
              <div className="participant-status">
                <div className="status-item">
                  {participant.isAudioOn ? (
                    <FiMic className="status-on" title="Audio On" />
                  ) : (
                    <FiMicOff className="status-off" title="Audio Off" />
                  )}
                </div>
                
                <div className="status-item">
                  {participant.isVideoOn ? (
                    <FiVideo className="status-on" title="Video On" />
                  ) : (
                    <FiVideoOff className="status-off" title="Video Off" />
                  )}
                </div>
                
                {participant.isSpeaking && (
                  <div className="speaking-indicator" title="Speaking">
                    <div className="pulse"></div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <style jsx>{`
        .participant-list {
          height: 100%;
          background: #1a1a1a;
          display: flex;
          flex-direction: column;
          color: #fff;
        }
        
        .participant-header {
          padding: 20px;
          border-bottom: 1px solid #333;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .participant-header h3 {
          margin: 0;
          font-size: 18px;
          font-weight: 600;
        }
        
        .close-btn {
          background: none;
          border: none;
          color: #888;
          cursor: pointer;
          padding: 5px;
          border-radius: 5px;
        }
        
        .close-btn:hover {
          background: #333;
          color: #fff;
        }
        
        .participant-scroll {
          flex: 1;
          overflow-y: auto;
          padding: 10px;
        }
        
        .participant-item {
          display: flex;
          align-items: center;
          padding: 12px;
          border-radius: 8px;
          margin-bottom: 8px;
          background: #2a2a2a;
          transition: all 0.3s;
        }
        
        .participant-item:hover {
          background: #333;
        }
        
        .participant-item.speaking {
          background: rgba(59, 130, 246, 0.2);
          border-left: 3px solid #3b82f6;
        }
        
        .participant-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: #3b82f6;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 12px;
        }
        
        .participant-info {
          flex: 1;
        }
        
        .participant-name {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 4px;
          font-weight: 500;
        }
        
        .host-icon {
          color: #fbbf24;
        }
        
        .share-icon {
          color: #10b981;
        }
        
        .participant-status {
          display: flex;
          gap: 12px;
          align-items: center;
        }
        
        .status-item {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
        }
        
        .status-on {
          color: #10b981;
        }
        
        .status-off {
          color: #ef4444;
        }
        
        .speaking-indicator {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #3b82f6;
          position: relative;
        }
        
        .pulse {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: #3b82f6;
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
        
        /* Scrollbar styling */
        .participant-scroll::-webkit-scrollbar {
          width: 6px;
        }
        
        .participant-scroll::-webkit-scrollbar-track {
          background: #1a1a1a;
        }
        
        .participant-scroll::-webkit-scrollbar-thumb {
          background: #444;
          border-radius: 3px;
        }
        
        .participant-scroll::-webkit-scrollbar-thumb:hover {
          background: #555;
        }
      `}</style>
    </div>
  );
};

export default ParticipantList;