import React, { useState } from 'react';
import { FiLock, FiX } from 'react-icons/fi';

const PasscodeModal = ({ onConfirm, onCancel, meetingTitle }) => {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setError('Passcode is required');
      return;
    }
    onConfirm(passcode);
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <div style={styles.title}>
            <FiLock size={24} />
            <h3>Meeting is Protected</h3>
          </div>
          <button style={styles.closeButton} onClick={onCancel}>
            <FiX size={20} />
          </button>
        </div>
        
        <div style={styles.content}>
          <p style={styles.description}>
            <strong>{meetingTitle}</strong> requires a passcode to join.
          </p>
          
          <form onSubmit={handleSubmit}>
            <input
              style={styles.input}
              type="password"
              placeholder="Enter meeting passcode"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                setError('');
              }}
              autoFocus
            />
            
            {error && <p style={styles.error}>{error}</p>}
            
            <div style={styles.buttons}>
              <button style={styles.cancelButton} type="button" onClick={onCancel}>
                Cancel
              </button>
              <button style={styles.submitButton} type="submit">
                Join Meeting
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    backdropFilter: 'blur(5px)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2000
  },
  modal: {
    background: 'rgba(30, 30, 60, 0.95)',
    backdropFilter: 'blur(10px)',
    borderRadius: '16px',
    width: '90%',
    maxWidth: '400px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
  },
  header: {
    padding: '20px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  title: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    color: '#fff'
  },
  closeButton: {
    background: 'transparent',
    border: 'none',
    color: 'rgba(255, 255, 255, 0.5)',
    cursor: 'pointer',
    padding: '5px',
    borderRadius: '5px'
  },
  content: {
    padding: '30px 20px'
  },
  description: {
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: '25px',
    textAlign: 'center'
  },
  input: {
    width: '100%',
    padding: '15px',
    borderRadius: '10px',
    border: '2px solid rgba(255, 255, 255, 0.1)',
    background: 'rgba(0, 0, 0, 0.3)',
    color: '#fff',
    fontSize: '16px',
    marginBottom: '15px'
  },
  error: {
    color: '#ff6b6b',
    fontSize: '14px',
    marginBottom: '15px'
  },
  buttons: {
    display: 'flex',
    gap: '10px'
  },
  cancelButton: {
    flex: 1,
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    background: 'transparent',
    color: 'rgba(255, 255, 255, 0.7)',
    cursor: 'pointer',
    fontSize: '14px'
  },
  submitButton: {
    flex: 1,
    padding: '12px',
    borderRadius: '8px',
    border: 'none',
    background: 'linear-gradient(45deg, #007bff, #00b4db)',
    color: '#fff',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500'
  }
};

export default PasscodeModal;