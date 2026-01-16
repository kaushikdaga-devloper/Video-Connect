import React from 'react';

const WaitingRoomPanel = ({
  waitingUsers = [],
  onAdmit,
  onReject,
  onClose,
  isHost = true
}) => {
  return (
    <div className="waiting-room-panel position-fixed top-0 end-0 h-100 bg-dark shadow-lg" style={{ width: '320px', zIndex: 1050 }}>
      <div className="h-100 d-flex flex-column">
        
        {/* Header */}
        <div className="p-4 border-bottom border-secondary">
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0 text-light">
              🕒 Waiting Room
              {waitingUsers.length > 0 && (
                <span className="badge bg-primary ms-2">{waitingUsers.length}</span>
              )}
            </h5>
            <button 
              className="btn btn-sm btn-outline-light rounded-circle"
              onClick={onClose}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
              </svg>
            </button>
          </div>
          <p className="text-muted small mt-2 mb-0">
            People waiting to join the meeting
          </p>
        </div>

        {/* User List */}
        <div className="flex-grow-1 overflow-auto p-3">
          {waitingUsers.length === 0 ? (
            <div className="text-center text-muted py-5">
              <div className="mb-3">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor" className="text-secondary">
                  <path d="M15.5 1h-8C6.12 1 5 2.12 5 3.5v17C5 21.88 6.12 23 7.5 23h8c1.38 0 2.5-1.12 2.5-2.5v-17C18 2.12 16.88 1 15.5 1zm-4 21c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4.5-4H7V4h9v14z"/>
                </svg>
              </div>
              <p>No one is waiting</p>
              <p className="small">People will appear here when they request to join</p>
            </div>
          ) : (
            <div className="list-group list-group-flush">
              {waitingUsers.map((user) => (
                <div key={user.socketId} className="list-group-item bg-transparent border-secondary px-0 py-3">
                  <div className="d-flex align-items-center justify-content-between">
                    <div className="d-flex align-items-center gap-3">
                      {/* Avatar */}
                      <div className="avatar-placeholder rounded-circle bg-primary bg-opacity-25 d-flex align-items-center justify-content-center" 
                           style={{ width: '40px', height: '40px' }}>
                        <span className="text-primary fw-bold">
                          {user.userName?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      </div>
                      
                      {/* User Info */}
                      <div>
                        <h6 className="mb-0 text-light">{user.userName}</h6>
                        <small className="text-muted">
                          Waiting to join...
                        </small>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    {isHost && (
                      <div className="d-flex gap-2">
                        <button
                          className="btn btn-success btn-sm rounded-circle"
                          onClick={() => onAdmit(user.socketId)}
                          title="Admit"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                          </svg>
                        </button>
                        <button
                          className="btn btn-danger btn-sm rounded-circle"
                          onClick={() => onReject(user.socketId)}
                          title="Reject"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {isHost && waitingUsers.length > 0 && (
          <div className="p-3 border-top border-secondary">
            <div className="d-grid gap-2">
              <button
                className="btn btn-primary"
                onClick={() => waitingUsers.forEach(user => onAdmit(user.socketId))}
              >
                🎉 Admit All
              </button>
              <button
                className="btn btn-outline-light"
                onClick={() => waitingUsers.forEach(user => onReject(user.socketId))}
              >
                ❌ Reject All
              </button>
            </div>
            <small className="text-muted d-block mt-2">
              You can also admit users individually
            </small>
          </div>
        )}

        {!isHost && (
          <div className="p-3 border-top border-secondary">
            <div className="alert alert-info mb-0">
              <small>
                <strong>Note:</strong> Only the host can manage the waiting room
              </small>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .waiting-room-panel {
          backdrop-filter: blur(10px);
          border-left: 1px solid #333;
        }
        
        .avatar-placeholder {
          transition: all 0.2s ease;
        }
        
        .list-group-item:hover .avatar-placeholder {
          transform: scale(1.1);
        }
        
        .btn-sm.rounded-circle {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
        }
      `}</style>
    </div>
  );
};

export default WaitingRoomPanel;