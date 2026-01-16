import React, { useEffect, useRef } from 'react';

const VideoTile = ({ stream, isLocal, userName, isHost }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div style={styles.videoContainer}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        style={styles.video}
      />
      <div style={styles.overlay}>
        <div style={styles.nameBadge}>
          {userName}
          {isHost && <span style={styles.hostBadge}> 👑</span>}
          {isLocal && <span style={styles.localBadge}> (You)</span>}
        </div>
      </div>
    </div>
  );
};

const styles = {
  videoContainer: {
    position: 'relative',
    backgroundColor: '#000',
    borderRadius: '8px',
    overflow: 'hidden',
    aspectRatio: '16/9'
  },
  video: {
    width: '100%',
    height: '100%',
    objectFit: 'cover'
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)',
    padding: '10px'
  },
  nameBadge: {
    color: '#fff',
    fontSize: '14px',
    fontWeight: '500'
  },
  hostBadge: {
    color: '#ffd700'
  },
  localBadge: {
    color: '#aaa'
  }
};

export default VideoTile;