import React, { useState } from 'react';
import { FiX, FiCopy, FiLink, FiCalendar, FiClock, FiUsers, FiShield } from 'react-icons/fi';

const MeetingInfoModal = ({ meetingId, meetingTitle, participants, onClose, isHost }) => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const meetingLink = `${window.location.origin}/meeting/${meetingId}`;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3>Meeting Information</h3>
          <button className="close-btn" onClick={onClose}>
            <FiX size={20} />
          </button>
        </div>
        
        <div className="modal-body">
          <div className="info-section">
            <div className="info-item">
              <div className="info-label">
                <FiCalendar />
                <span>Meeting Title</span>
              </div>
              <div className="info-value">{meetingTitle || 'Video Meeting'}</div>
            </div>
            
            <div className="info-item">
              <div className="info-label">
                <FiLink />
                <span>Meeting ID</span>
              </div>
              <div className="info-value meeting-id">
                <code>{meetingId}</code>
                <button 
                  className="copy-btn" 
                  onClick={() => copyToClipboard(meetingId)}
                  title="Copy Meeting ID"
                >
                  <FiCopy />
                  {copied && <span className="copied-text">Copied!</span>}
                </button>
              </div>
            </div>
            
            <div className="info-item">
              <div className="info-label">
                <FiUsers />
                <span>Participants</span>
              </div>
              <div className="info-value">{participants} connected</div>
            </div>
            
            <div className="info-item">
              <div className="info-label">
                <FiClock />
                <span>Meeting Link</span>
              </div>
              <div className="info-value meeting-link">
                <input 
                  type="text" 
                  value={meetingLink} 
                  readOnly 
                  className="link-input"
                />
                <button 
                  className="copy-btn" 
                  onClick={() => copyToClipboard(meetingLink)}
                  title="Copy Meeting Link"
                >
                  <FiCopy />
                </button>
              </div>
            </div>
            
            {isHost && (
              <div className="info-item">
                <div className="info-label">
                  <FiShield />
                  <span>Host Controls</span>
                </div>
                <div className="info-value">
                  <div className="host-controls">
                    <button className="control-btn">Mute All</button>
                    <button className="control-btn">Stop All Video</button>
                    <button className="control-btn danger">End Meeting</button>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          <div className="modal-footer">
            <button className="btn secondary" onClick={onClose}>
              Close
            </button>
            <button className="btn primary" onClick={() => copyToClipboard(meetingLink)}>
              Copy Invitation
            </button>
          </div>
        </div>
      </div>
      
      <style jsx>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(5px);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
          padding: 20px;
        }
        
        .modal-content {
          background: #1a1a1a;
          border-radius: 12px;
          width: 100%;
          max-width: 500px;
          max-height: 90vh;
          overflow: hidden;
          border: 1px solid #333;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        }
        
        .modal-header {
          padding: 20px 24px;
          border-bottom: 1px solid #333;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .modal-header h3 {
          margin: 0;
          color: #fff;
          font-size: 20px;
          font-weight: 600;
        }
        
        .close-btn {
          background: none;
          border: none;
          color: #888;
          cursor: pointer;
          padding: 5px;
          border-radius: 5px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .close-btn:hover {
          background: #333;
          color: #fff;
        }
        
        .modal-body {
          padding: 24px;
          overflow-y: auto;
          max-height: calc(90vh - 130px);
        }
        
        .info-section {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        .info-item {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .info-label {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #888;
          font-size: 14px;
        }
        
        .info-value {
          color: #fff;
          font-size: 16px;
        }
        
        .meeting-id, .meeting-link {
          display: flex;
          align-items: center;
          gap: 10px;
          justify-content: space-between;
        }
        
        .meeting-id code {
          background: #2a2a2a;
          padding: 8px 12px;
          border-radius: 6px;
          font-family: 'Courier New', monospace;
          font-size: 14px;
          flex: 1;
        }
        
        .link-input {
          flex: 1;
          background: #2a2a2a;
          border: 1px solid #444;
          border-radius: 6px;
          padding: 8px 12px;
          color: #fff;
          font-size: 14px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        
        .link-input:focus {
          outline: none;
          border-color: #3b82f6;
        }
        
        .copy-btn {
          background: #3b82f6;
          border: none;
          color: white;
          padding: 8px 12px;
          border-radius: 6px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 14px;
          position: relative;
          transition: all 0.3s;
        }
        
        .copy-btn:hover {
          background: #2563eb;
        }
        
        .copied-text {
          position: absolute;
          top: -25px;
          left: 50%;
          transform: translateX(-50%);
          background: #10b981;
          color: white;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
          white-space: nowrap;
        }
        
        .host-controls {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }
        
        .control-btn {
          background: #3b82f6;
          border: none;
          color: white;
          padding: 8px 16px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          transition: all 0.3s;
        }
        
        .control-btn:hover {
          background: #2563eb;
        }
        
        .control-btn.danger {
          background: #ef4444;
        }
        
        .control-btn.danger:hover {
          background: #dc2626;
        }
        
        .modal-footer {
          padding-top: 24px;
          margin-top: 24px;
          border-top: 1px solid #333;
          display: flex;
          justify-content: flex-end;
          gap: 12px;
        }
        
        .btn {
          padding: 10px 20px;
          border-radius: 6px;
          border: none;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          transition: all 0.3s;
        }
        
        .btn.primary {
          background: #3b82f6;
          color: white;
        }
        
        .btn.primary:hover {
          background: #2563eb;
        }
        
        .btn.secondary {
          background: #444;
          color: white;
        }
        
        .btn.secondary:hover {
          background: #555;
        }
        
        /* Scrollbar styling */
        .modal-body::-webkit-scrollbar {
          width: 6px;
        }
        
        .modal-body::-webkit-scrollbar-track {
          background: #1a1a1a;
        }
        
        .modal-body::-webkit-scrollbar-thumb {
          background: #444;
          border-radius: 3px;
        }
        
        .modal-body::-webkit-scrollbar-thumb:hover {
          background: #555;
        }
        
        @media (max-width: 768px) {
          .modal-content {
            max-width: 90vw;
          }
          
          .host-controls {
            flex-direction: column;
          }
          
          .modal-footer {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
};

export default MeetingInfoModal;