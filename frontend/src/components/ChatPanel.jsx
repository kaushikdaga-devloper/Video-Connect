import React, { useState, useRef, useEffect } from "react";
import { FiSend, FiUser, FiMic, FiMicOff, FiClock } from "react-icons/fi";

const ChatPanel = ({ messages = [], onSendMessage, disabled = false, displayName }) => {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && !disabled && onSendMessage) {
      onSendMessage(input.trim());
      setInput("");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const formatTime = (timestamp) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString([], { hour: '2-digit', minute:'2-digit' });
    } catch {
      return 'Just now';
    }
  };

  return (
    <div className="h-100 d-flex flex-column">
      {/* Header */}
      <div className="panel-header border-bottom">
        <div>
          <h5 className="fw-semibold mb-1">Meeting Chat</h5>
          <p className="small text-muted mb-0">
            {disabled ? "Chat is disabled by host" : "Messages are visible to everyone"}
          </p>
        </div>
        {disabled && (
          <span className="badge bg-warning text-dark" role="status">
            <i className="bi bi-lock me-1"></i>Disabled
          </span>
        )}
      </div>

      {/* Messages Container */}
      <div className="panel-content bg-light">
        {messages.length === 0 ? (
          <div className="h-100 d-flex flex-column align-items-center justify-content-center text-center text-muted p-4">
            <div className="rounded-circle bg-white p-4 shadow-sm mb-3">
              <FiUser size={32} className="opacity-50" />
            </div>
            <h6 className="fw-semibold mb-2">No messages yet</h6>
            <p className="small">Start a conversation with participants</p>
          </div>
        ) : (
          <div className="chat-messages">
            {messages.map((message, index) => {
              const isOwn = message.sender === displayName;
              const isHost = message.isHost;
              const showHeader = index === 0 || messages[index - 1].sender !== message.sender;
              const sameSender = index > 0 && messages[index - 1].sender === message.sender;

              return (
                <div 
                  key={message.id || index} 
                  className={`chat-message ${isOwn ? 'own-message' : 'other-message'} ${sameSender ? 'mt-1' : 'mt-3'}`}
                >
                  {showHeader && (
                    <div className="d-flex align-items-center mb-1">
                      <span className="fw-semibold small">
                        {message.sender}
                        {isHost && (
                          <span className="badge bg-primary ms-1" style={{ fontSize: '0.65rem' }}>
                            Host
                          </span>
                        )}
                      </span>
                      <span className="ms-2 small text-muted">
                        <FiClock size={10} className="me-1" />
                        {formatTime(message.timestamp)}
                      </span>
                    </div>
                  )}
                  
                  <div className="message-content">{message.content}</div>
                  
                  {!showHeader && (
                    <div className="text-end mt-1">
                      <small className="text-muted opacity-75">
                        {formatTime(message.timestamp)}
                      </small>
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="chat-input-container">
        <form onSubmit={handleSubmit} className="position-relative">
          <div className="input-group">
            <input
              ref={inputRef}
              type="text"
              className="form-control border-primary-subtle"
              placeholder={disabled ? "Chat is disabled by host" : "Type your message here..."}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={disabled}
              aria-label="Chat message input"
              aria-describedby={disabled ? "chat-disabled-help" : "chat-help"}
              autoComplete="off"
            />
            <button
              type="submit"
              className="btn btn-primary d-flex align-items-center"
              disabled={disabled || !input.trim()}
              aria-label="Send message"
            >
              <FiSend size={18} />
            </button>
          </div>
        </form>
        
        <div className="mt-2 d-flex justify-content-between align-items-center">
          <small id={disabled ? "chat-disabled-help" : "chat-help"} className="text-muted">
            {disabled ? (
              <>
                <i className="bi bi-info-circle me-1"></i>
                Only host can send messages
              </>
            ) : (
              <>
                <i className="bi bi-keyboard me-1"></i>
                Press Enter to send
              </>
            )}
          </small>
          <small className="text-muted">
            {messages.length} message{messages.length !== 1 ? 's' : ''}
          </small>
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;