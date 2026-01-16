import React, { useState, useEffect, useRef } from 'react';

const ChatPanel = ({ meetingId, currentUser, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isConnected, setIsConnected] = useState(true);
  const messagesEndRef = useRef(null);

  // Mock messages for demo
  const mockMessages = [
    { id: 1, userId: 'system', userName: 'System', text: 'Welcome to the meeting!', timestamp: '10:00 AM', isSystem: true },
    { id: 2, userId: 'host1', userName: 'John Doe', text: 'Hello everyone!', timestamp: '10:01 AM' },
    { id: 3, userId: 'guest1', userName: 'Jane Smith', text: 'Hi John, glad to be here!', timestamp: '10:02 AM' },
  ];

  useEffect(() => {
    // Initialize with mock messages
    setMessages(mockMessages);
  }, []);

  useEffect(() => {
    // Scroll to bottom when messages change
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const message = {
      id: Date.now(),
      userId: currentUser?._id || 'current',
      userName: currentUser?.username || 'You',
      text: newMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages([...messages, message]);
    setNewMessage('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  return (
    <div className="chat-panel position-fixed top-0 end-0 h-100 bg-dark shadow-lg" style={{ width: '320px', zIndex: 1050 }}>
      <div className="h-100 d-flex flex-column">
        
        {/* Header */}
        <div className="p-4 border-bottom border-secondary">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h5 className="mb-0 text-light">💬 Meeting Chat</h5>
              <small className={`text-${isConnected ? 'success' : 'danger'}`}>
                {isConnected ? 'Connected' : 'Disconnected'}
              </small>
            </div>
            <button 
              className="btn btn-sm btn-outline-light rounded-circle"
              onClick={onClose}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-grow-1 overflow-auto p-3">
          {messages.length === 0 ? (
            <div className="text-center text-muted py-5">
              <div className="mb-3">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor" className="text-secondary">
                  <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/>
                </svg>
              </div>
              <p>No messages yet</p>
              <p className="small">Start the conversation!</p>
            </div>
          ) : (
            <div className="messages-container">
              {messages.map((message) => (
                <div 
                  key={message.id} 
                  className={`message mb-3 ${message.userId === currentUser?._id ? 'message-sent' : 'message-received'}`}
                >
                  {/* System Message */}
                  {message.isSystem ? (
                    <div className="text-center">
                      <span className="badge bg-secondary bg-opacity-25 text-muted px-3 py-1 rounded-pill">
                        {message.text}
                      </span>
                      <small className="d-block text-muted mt-1">{message.timestamp}</small>
                    </div>
                  ) : (
                    <>
                      {/* Sender Name */}
                      <small className="d-block mb-1 text-muted">
                        {message.userName}
                        {message.userId === currentUser?._id && ' (You)'}
                      </small>
                      
                      {/* Message Bubble */}
                      <div className={`message-bubble p-3 rounded-3 ${message.userId === currentUser?._id ? 'bg-primary text-light' : 'bg-secondary bg-opacity-25 text-light'}`}>
                        <p className="mb-0">{message.text}</p>
                      </div>
                      
                      {/* Timestamp */}
                      <small className="d-block text-muted mt-1 text-end">
                        {message.timestamp}
                      </small>
                    </>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Message Input */}
        <div className="p-3 border-top border-secondary">
          <form onSubmit={handleSendMessage}>
            <div className="input-group">
              <textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type a message..."
                className="form-control bg-dark text-light border-secondary"
                rows="2"
                style={{ resize: 'none' }}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!newMessage.trim()}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                </svg>
              </button>
            </div>
            <small className="text-muted mt-2 d-block">
              Press Enter to send, Shift+Enter for new line
            </small>
          </form>
        </div>

      </div>

      <style jsx>{`
        .chat-panel {
          backdrop-filter: blur(10px);
          border-left: 1px solid #333;
        }
        
        .messages-container {
          min-height: 100%;
        }
        
        .message-bubble {
          max-width: 85%;
          word-wrap: break-word;
        }
        
        .message-sent .message-bubble {
          margin-left: auto;
          border-bottom-right-radius: 0 !important;
        }
        
        .message-received .message-bubble {
          margin-right: auto;
          border-bottom-left-radius: 0 !important;
        }
        
        .form-control:focus {
          background-color: #1a1a1a;
          border-color: #0d6efd;
          box-shadow: 0 0 0 0.25rem rgba(13, 110, 253, 0.25);
          color: #ffffff;
        }
        
        .form-control::placeholder {
          color: #6c757d;
        }
      `}</style>
    </div>
  );
};

export default ChatPanel;